using MatForge.Data.Entities;
using Riok.Mapperly.Abstractions;

namespace MatForge.Application.Features.Goals;

[Mapper]
public static partial class GoalMapper
{
    // The computed fields come from GoalCalculator
    [MapperRequiredMapping(RequiredMappingStrategy.Target)]
    public static partial GoalDto ToDto(Goal goal, int? currentValue, decimal? progress, GoalState state, int? daysRemaining);

    // The service sets the owner and the creation time
    [MapperIgnoreTarget(nameof(Goal.Id))]
    [MapperIgnoreTarget(nameof(Goal.UserId))]
    [MapperIgnoreTarget(nameof(Goal.User))]
    [MapperIgnoreTarget(nameof(Goal.CreatedAtUtc))]
    [MapperIgnoreTarget(nameof(Goal.Competition))]
    public static partial Goal ToEntity(GoalRequest request);
}
