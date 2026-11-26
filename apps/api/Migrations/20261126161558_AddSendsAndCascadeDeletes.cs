using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace ClimbingApp.Api.Migrations
{
    /// <inheritdoc />
    public partial class AddSendsAndCascadeDeletes : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropForeignKey(
                name: "FK_routes_boards_board_id",
                table: "routes");

            migrationBuilder.DropForeignKey(
                name: "fk_users_boards_default_board_id",
                table: "users");

            migrationBuilder.DropIndex(
                name: "IX_users_default_board_id",
                table: "users");

            migrationBuilder.DropColumn(
                name: "default_board_id",
                table: "users");

            migrationBuilder.CreateTable(
                name: "route_sends",
                columns: table => new
                {
                    id = table.Column<Guid>(type: "uuid", nullable: false),
                    route_id = table.Column<Guid>(type: "uuid", nullable: false),
                    user_id = table.Column<string>(type: "text", nullable: false),
                    sent_at = table.Column<DateTime>(type: "timestamp with time zone", nullable: false),
                    attempts = table.Column<int>(type: "integer", nullable: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_route_sends", x => x.id);
                    table.ForeignKey(
                        name: "fk_route_sends_routes_route_id",
                        column: x => x.route_id,
                        principalTable: "routes",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Cascade);
                    table.ForeignKey(
                        name: "fk_route_sends_users_user_id",
                        column: x => x.user_id,
                        principalTable: "users",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Restrict);
                });

            migrationBuilder.CreateIndex(
                name: "idx_route_sends_route_id",
                table: "route_sends",
                column: "route_id");

            migrationBuilder.CreateIndex(
                name: "idx_route_sends_user_id",
                table: "route_sends",
                column: "user_id");

            migrationBuilder.AddForeignKey(
                name: "FK_routes_boards_board_id",
                table: "routes",
                column: "board_id",
                principalTable: "boards",
                principalColumn: "id",
                onDelete: ReferentialAction.Cascade);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropForeignKey(
                name: "FK_routes_boards_board_id",
                table: "routes");

            migrationBuilder.DropTable(
                name: "route_sends");

            migrationBuilder.AddColumn<Guid>(
                name: "default_board_id",
                table: "users",
                type: "uuid",
                nullable: true);

            migrationBuilder.CreateIndex(
                name: "IX_users_default_board_id",
                table: "users",
                column: "default_board_id");

            migrationBuilder.AddForeignKey(
                name: "FK_routes_boards_board_id",
                table: "routes",
                column: "board_id",
                principalTable: "boards",
                principalColumn: "id");

            migrationBuilder.AddForeignKey(
                name: "fk_users_boards_default_board_id",
                table: "users",
                column: "default_board_id",
                principalTable: "boards",
                principalColumn: "id",
                onDelete: ReferentialAction.SetNull);
        }
    }
}
