using System.ComponentModel.DataAnnotations;
using MatForge.Data.Enums;

namespace MatForge.Application.Features.Goals;

public record GoalDto(
    int Id,
    GoalType Type,
    string Title,
    string? Description,
    DateOnly? StartDate,
    DateOnly? EndDate,
    int? TargetValue,
    int? CompetitionId,
    int? ManualProgressPercent,
    bool IsArchived,
    int? CurrentValue,
    decimal? Progress,
    GoalState State,
    int? DaysRemaining);

// Type is nullable so that a missing value fails [Required] instead of becoming the C# default
public class GoalRequest
{
    [Required]
    public GoalType? Type { get; init; }

    [Required]
    [StringLength(150)]
    public string Title { get; init; } = string.Empty;

    [StringLength(1000)]
    public string? Description { get; init; }

    public DateOnly? StartDate { get; init; }
    public DateOnly? EndDate { get; init; }

    [Range(1, 10000)]
    public int? TargetValue { get; init; }

    public int? CompetitionId { get; init; }

    [Range(0, 100)]
    public int? ManualProgressPercent { get; init; }

    public bool IsArchived { get; init; }
}

public class GoalListQuery
{
    public bool IncludeArchived { get; init; }
}
