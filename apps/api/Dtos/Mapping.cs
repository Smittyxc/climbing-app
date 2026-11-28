using ClimbingApp.Api.Models;

namespace ClimbingApp.Api.Dtos;

public static class Mapping
{
    public static HoldDto ToHoldDto(this Hold h) => new()
    {
        Id = h.Id,
        BoardId = h.BoardId ?? Guid.Empty,
        XCenter = h.XCenter,
        YCenter = h.YCenter,
        Width = h.Width,
        Height = h.Height,
        Confidence = h.Confidence,
    };

    public static RouteDto ToRouteDto(ClimbRoute r) => new()
    {
        Id = r.Id,
        BoardId = r.BoardId,
        UserId = r.UserId,
        Name = r.Name,
        Grade = r.Grade,
        CreatedAt = r.CreatedAt,
    };

    public static SendDto ToSendDto(RouteSend send, ClimbRoute route) => new()
    {
        Id = send.Id,
        RouteId = send.RouteId,
        RouteName = route.Name,
        Grade = route.Grade,
        BoardId = route.BoardId,
        BoardName = route.Board?.Name,
        SentAt = send.SentAt,
        Attempts = send.Attempts,
    };
}
