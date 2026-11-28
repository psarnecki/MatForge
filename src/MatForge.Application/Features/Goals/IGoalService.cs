namespace MatForge.Application.Features.Goals;

public interface IGoalService
{
    Task<List<GoalDto>> GetAllAsync(GoalListQuery query, CancellationToken cancellationToken);
    Task<GoalDto> GetAsync(int id, CancellationToken cancellationToken);
    Task<GoalDto> CreateAsync(GoalRequest request, CancellationToken cancellationToken);
    Task<GoalDto> UpdateAsync(int id, GoalRequest request, CancellationToken cancellationToken);
    Task DeleteAsync(int id, CancellationToken cancellationToken);
}
