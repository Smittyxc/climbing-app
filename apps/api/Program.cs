using System.Text.Json;
using ClimbingApp.Api.Auth;
using ClimbingApp.Api.Data;
using ClimbingApp.Api.Services;
using FirebaseAdmin;
using Google.Apis.Auth.OAuth2;
using Microsoft.EntityFrameworkCore;
using Scalar.AspNetCore;

var builder = WebApplication.CreateBuilder(args);

// Instantiate Firebase authentication
try
{
    FirebaseApp.Create(new AppOptions
    {
        Credential = GoogleCredential.GetApplicationDefault(),
        ProjectId = builder.Configuration["FIREBASE_PROJECT_ID"],
    });
}
catch (Exception ex)
{
    Console.WriteLine($"[startup] Firebase Admin could not be initialised (auth will reject requests): {ex.Message}");
}

// Database
builder.Services.AddDbContext<AppDbContext>(options =>
    options.UseNpgsql(ConnectionStringFactory.Build(builder.Configuration)));

// Application services
builder.Services.AddScoped<UserService>();
builder.Services.AddScoped<IBoardService, BoardService>();
builder.Services.AddScoped<IRouteService, RouteService>();
builder.Services.AddSingleton<IStorageService, GcsStorageService>();
builder.Services.AddHttpClient<IDetectorClient, DetectorClient>();

// Permit production and dev API access
var allowedOrigins = (builder.Configuration["AllowedOrigins"] ?? "http://localhost:5173")
    .Split(',', StringSplitOptions.RemoveEmptyEntries | StringSplitOptions.TrimEntries);

builder.Services.AddCors(options =>
    options.AddDefaultPolicy(policy =>
    {
        if (allowedOrigins.Contains("*"))
        {
            policy.AllowAnyOrigin().AllowAnyHeader().AllowAnyMethod();
        }
        else
        {
            policy.WithOrigins(allowedOrigins).AllowAnyHeader().AllowAnyMethod();
        }
    }));

builder.Services
    .AddControllers()
    .AddJsonOptions(options =>
        options.JsonSerializerOptions.PropertyNamingPolicy = JsonNamingPolicy.SnakeCaseLower);

builder.Services.AddOpenApi();

// Migrate-only mode: runs pending EF migrations during Cloud Build re-deployments
var migrateOnly = args.Contains("--migrate-only", StringComparer.OrdinalIgnoreCase)
    || string.Equals(builder.Configuration["MIGRATE_ONLY"], "true", StringComparison.OrdinalIgnoreCase);

var app = builder.Build();

// If Cloud Build is migrating the DB, perform migration then exit
if (migrateOnly
    || string.Equals(app.Configuration["RUN_MIGRATIONS"], "true", StringComparison.OrdinalIgnoreCase))
{
    using var scope = app.Services.CreateScope();
    var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
    if (db.Database.GetMigrations().Any())
    {
        db.Database.Migrate();
    }
    else if (migrateOnly)
    {
        Console.Error.WriteLine(
            "[migrate] No migrations were found. Generate one with: dotnet ef migrations add InitialCreate");
        return 1;
    }
    else
    {
        Console.WriteLine(
            "[startup] RUN_MIGRATIONS=true but no migrations were found. Generate one with: " +
            "dotnet ef migrations add InitialCreate");
    }
}

if (migrateOnly)
{
    Console.WriteLine("[migrate] Done.");
    return 0;
}

app.UseCors();

// Translate unauthenticated errors into HTTP 401.
app.Use(async (context, next) =>
{
    try
    {
        await next();
    }
    catch (UnauthorizedAccessException)
    {
        context.Response.StatusCode = StatusCodes.Status401Unauthorized;
    }
});

app.UseMiddleware<FirebaseAuthMiddleware>();
app.MapControllers();
app.MapOpenApi();
app.MapScalarApiReference();
app.MapGet("/health", () => Results.Ok(new { status = "ok" }));

app.Run();
return 0;
