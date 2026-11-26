resource "google_project_service" "apis" {
  for_each = toset([
    "run.googleapis.com",
    "sqladmin.googleapis.com",
    "cloudbuild.googleapis.com",
    "artifactregistry.googleapis.com",
    "secretmanager.googleapis.com",
    "storage.googleapis.com",
    "iam.googleapis.com",
    "iamcredentials.googleapis.com",
    "identitytoolkit.googleapis.com"
  ])
  service            = each.key
  disable_on_destroy = false
}

// Google Artifact Registry for Docker container image storage
resource "google_artifact_registry_repository" "app" {
  location      = var.default_region
  repository_id = "climbing-app"
  description   = "Climbing app container images"
  format        = "DOCKER"
  cleanup_policies {
    id     = "keep-recent"
    action = "KEEP"
    most_recent_versions {
      keep_count = 6
    }
  }
}

resource "google_storage_bucket" "images" {
  name          = "${var.project_id}-climbing-images"
  location      = var.default_region
  storage_class = "STANDARD"

  uniform_bucket_level_access = true
  public_access_prevention    = "enforced"
  // Frontend renders image in Konva, CORS needed
  cors {
    origin          = ["https://climbing-app-swart.vercel.app", "http://localhost:5173"]
    method          = ["GET"]
    response_header = ["Content-Type"]
    max_age_seconds = 3600
  }
}

resource "random_password" "db" {
  length  = 24
  special = false
}

resource "random_password" "db_root" {
  length  = 24
  special = false
}

// Least privileged user for database access
resource "google_sql_user" "app" {
  name     = "climbing_app"
  instance = google_sql_database_instance.db.name
  password = random_password.db.result
}

resource "google_secret_manager_secret" "db_password" {
  secret_id = "climbing-db-password"
  replication {
    auto {}
  }
  depends_on = [google_project_service.apis]
}

resource "google_secret_manager_secret_version" "db_password" {
  secret      = google_secret_manager_secret.db_password.id
  secret_data = random_password.db.result
}

resource "google_sql_database_instance" "db" {
  name             = "climbing-db"
  region           = var.default_region
  database_version = "POSTGRES_16"
  root_password    = random_password.db_root.result
  settings {
    tier      = "db-f1-micro"
    edition   = "ENTERPRISE"
    disk_size = 10
    // NOTE: going private-IP-only (ipv4_enabled = false) is deferred — it requires
    // Private Service Access (reserved range + service networking peering) plus a
    // VPC connector + egress on the API service, or the unix socket loses its only
    // connectivity path. Tracked in docs/TODO.md; not a bare ip_configuration change.
  }
  deletion_protection = false
}

resource "google_sql_database" "app" {
  name     = "climbing_db"
  instance = google_sql_database_instance.db.name
}

output "db_connection_name" {
  value = google_sql_database_instance.db.connection_name
}

// Provision service accounts for both Cloud Runs
resource "google_service_account" "api_sa" {
  account_id   = "api-service-account"
  display_name = "API Service Account"
}

resource "google_service_account" "ml_sa" {
  account_id   = "ml-service-account"
  display_name = "ML Service Account"
}

// Add necessary permissions to specific roles
resource "google_project_iam_member" "app_api" {
  project = var.project_id
  role    = "roles/cloudsql.client"
  member  = "serviceAccount:${google_service_account.api_sa.email}"
}

resource "google_storage_bucket_iam_member" "api_storage" {
  bucket = google_storage_bucket.images.name
  role   = "roles/storage.objectAdmin"
  member = "serviceAccount:${google_service_account.api_sa.email}"
}

resource "google_secret_manager_secret_iam_member" "api_db_password" {
  secret_id = google_secret_manager_secret.db_password.id
  role      = "roles/secretmanager.secretAccessor"
  member    = "serviceAccount:${google_service_account.api_sa.email}"
}

// API must be able to sign URLs
resource "google_service_account_iam_member" "api_self_token_creator" {
  service_account_id = google_service_account.api_sa.name
  role               = "roles/iam.serviceAccountTokenCreator"
  member             = "serviceAccount:${google_service_account.api_sa.email}"
}

resource "google_cloud_run_v2_service" "ml" {
  name                = "climbing-ml"
  location            = var.default_region
  deletion_protection = false
  ingress             = "INGRESS_TRAFFIC_INTERNAL_ONLY"
  scaling {
    max_instance_count = 2
    # to add for demo
    # min_instance_count = 1
  }

  template {
    containers {
      image = "us-east1-docker.pkg.dev/${var.project_id}/climbing-app/ml:latest"
      env {
        name  = "INFERENCE_MODE"
        value = "yolo"
      }
      resources { limits = { cpu = "2", memory = "4Gi" } }
    }
    timeout         = "300s"
    service_account = google_service_account.ml_sa.email
  }
}

resource "google_cloud_run_v2_service" "api" {
  name                = "climbing-api"
  location            = var.default_region
  deletion_protection = false

  scaling {
    max_instance_count = 2
  }

  template {
    service_account = google_service_account.api_sa.email
    volumes {
      name = "cloudsql"
      cloud_sql_instance {
        instances = [google_sql_database_instance.db.connection_name]
      }
    }
    containers {
      image = "us-east1-docker.pkg.dev/${var.project_id}/climbing-app/api:latest"
      volume_mounts {
        name       = "cloudsql"
        mount_path = "/cloudsql"
      }
      env {
        name  = "GCP_PROJECT_ID"
        value = var.project_id
      }
      env {
        name  = "GCS_BUCKET_NAME"
        value = "${var.project_id}-climbing-images"
      }
      env {
        name  = "CLOUD_SQL_CONNECTION_NAME"
        value = google_sql_database_instance.db.connection_name
      }
      env {
        name  = "CLOUD_SQL_DB"
        value = "climbing_db"
      }
      env {
        name  = "CLOUD_SQL_USER"
        value = "climbing_app"
      }
      env {
        name  = "FIREBASE_PROJECT_ID"
        value = var.project_id
      }
      env {
        name  = "AllowedOrigins"
        value = "https://climbing-app-swart.vercel.app,http://localhost:5173"
      }
      env {
        name  = "SIGNED_URL_TTL_MINUTES"
        value = "60"
      }
      env {
        name  = "ML_SERVICE_URL"
        value = google_cloud_run_v2_service.ml.uri
      }
      env {
        name  = "ASPNETCORE_FORWARDEDHEADERS_ENABLED"
        value = "true"
      }

      env {
        name = "CLOUD_SQL_PASSWORD"
        value_source {
          secret_key_ref {
            secret  = google_secret_manager_secret.db_password.secret_id
            version = "latest"
          }
        }
      }
    }
  }
}

// Allow Cloud Run API to trigger Cloud Run ML instance
resource "google_cloud_run_v2_service_iam_member" "app_api" {
  name     = google_cloud_run_v2_service.ml.name
  role     = "roles/run.invoker"
  member   = "serviceAccount:${google_service_account.api_sa.email}"
  location = var.default_region
}

resource "google_cloud_run_v2_service_iam_member" "public" {
  name     = google_cloud_run_v2_service.api.name
  location = var.default_region
  role     = "roles/run.invoker"
  member   = "allUsers"
}

resource "google_service_account" "cloudbuild_trigger" {
  account_id   = "cloudbuild-trigger"
  display_name = "Cloud Build trigger SA"
}

resource "google_project_iam_member" "cloudbuild_trigger" {
  for_each = toset([
    "roles/cloudbuild.builds.builder",
    "roles/run.admin",
    "roles/artifactregistry.writer"
  ])
  project = var.project_id
  role    = each.key
  member  = "serviceAccount:${google_service_account.cloudbuild_trigger.email}"
}

// Allow Cloud Build to "act as" the API and ML services so they can re-deploy
resource "google_service_account_iam_member" "cloudbuild_actas_api" {
  service_account_id = google_service_account.api_sa.name
  role               = "roles/iam.serviceAccountUser"
  member             = "serviceAccount:${google_service_account.cloudbuild_trigger.email}"
}

resource "google_service_account_iam_member" "cloudbuild_actas_ml" {
  service_account_id = google_service_account.ml_sa.name
  role               = "roles/iam.serviceAccountUser"
  member             = "serviceAccount:${google_service_account.cloudbuild_trigger.email}"
}
