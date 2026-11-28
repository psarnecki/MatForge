using MatForge.Application.Features.Goals;
using Microsoft.AspNetCore.Mvc;

namespace MatForge.Api.Controllers;

[ApiController]
[Route("api/goals")]
public class GoalsController(IGoalService goalService) : ControllerBase
{
    [HttpGet]
    public Task<List<GoalDto>> GetAll([FromQuery] GoalListQuery query, CancellationToken cancellationToken) =>
        goalService.GetAllAsync(query, cancellationToken);

    [HttpGet("{id:int}")]
    public Task<GoalDto> Get(int id, CancellationToken cancellationToken) =>
        goalService.GetAsync(id, cancellationToken);

    [HttpPost]
    public async Task<ActionResult<GoalDto>> Create(GoalRequest request, CancellationToken cancellationToken)
    {
        var goal = await goalService.CreateAsync(request, cancellationToken);
        return Created($"/api/goals/{goal.Id}", goal);
    }

    [HttpPut("{id:int}")]
    public Task<GoalDto> Update(int id, GoalRequest request, CancellationToken cancellationToken) =>
        goalService.UpdateAsync(id, request, cancellationToken);

    [HttpDelete("{id:int}")]
    public async Task<IActionResult> Delete(int id, CancellationToken cancellationToken)
    {
        await goalService.DeleteAsync(id, cancellationToken);
        return NoContent();
    }
}
