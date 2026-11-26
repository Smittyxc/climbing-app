namespace ClimbingApp.Api.Models;

public class RouteSend
{
    public Guid Id { get; set; }
    public Guid RouteId { get; set; }
    public string UserId { get; set; } = "";
    public DateTime SentAt { get; set; }
    public int? Attempts { get; set; }

    public ClimbRoute Route { get; set; } = null!;
}
