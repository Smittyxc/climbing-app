using ClimbingApp.Api.Models;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace ClimbingApp.Api.Data.Configurations;

public class RouteSendConfiguration : IEntityTypeConfiguration<RouteSend>
{
    public void Configure(EntityTypeBuilder<RouteSend> e)
    {
        e.ToTable("route_sends");
        e.HasKey(x => x.Id);
        e.Property(x => x.Id).HasColumnName("id").ValueGeneratedNever();
        e.Property(x => x.RouteId).HasColumnName("route_id");
        e.Property(x => x.UserId).HasColumnName("user_id");
        e.Property(x => x.SentAt).HasColumnName("sent_at").ValueGeneratedNever();
        e.Property(x => x.Attempts).HasColumnName("attempts");
        e.HasIndex(x => x.UserId).HasDatabaseName("idx_route_sends_user_id");
        e.HasIndex(x => x.RouteId).HasDatabaseName("idx_route_sends_route_id");
        e.HasOne(x => x.Route).WithMany()
            .HasForeignKey(x => x.RouteId)
            .HasConstraintName("fk_route_sends_routes_route_id")
            .OnDelete(DeleteBehavior.Cascade);
        e.HasOne<UserProfile>().WithMany()
            .HasForeignKey(x => x.UserId)
            .HasConstraintName("fk_route_sends_users_user_id")
            .OnDelete(DeleteBehavior.Restrict);
    }
}
