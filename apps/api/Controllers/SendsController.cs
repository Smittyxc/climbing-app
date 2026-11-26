using ClimbingApp.Api.Auth;
using ClimbingApp.Api.Dtos;
using ClimbingApp.Api.Services;
using Microsoft.AspNetCore.Mvc;

namespace ClimbingApp.Api.Controllers;

[ApiController]
[Route("api/sends")]
public class SendsController : ControllerBase
{
    private readonly IRouteService _routes;

    public SendsController(IRouteService routes) => _routes = routes;

    [HttpGet]
    public async Task<ActionResult<List<SendDto>>> GetAll(CancellationToken ct)
    {
        var uid = HttpContext.GetUserId();
        return Ok(await _routes.GetSendsAsync(uid, ct));
    }

    [HttpDelete("{id:guid}")]
    public async Task<IActionResult> Delete(Guid id, CancellationToken ct)
    {
        var uid = HttpContext.GetUserId();
        return await _routes.DeleteSendAsync(uid, id, ct) ? NoContent() : NotFound();
    }
}
