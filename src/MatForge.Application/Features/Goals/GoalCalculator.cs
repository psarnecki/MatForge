using MatForge.Application.Features.Analytics.Calculators;
using MatForge.Data.Entities;
using MatForge.Data.Enums;

namespace MatForge.Application.Features.Goals;

public enum GoalState
{
    InProgress,
    Achieved,
    Expired
}

public record GoalSessionRow(DateOnly Date, int Rounds);

public record GoalProgress(int? CurrentValue, decimal? Progress, GoalState State, int? DaysRemaining);

// Computes progress on read, prep goals need the competition loaded
public static class GoalCalculator
{
    public static GoalProgress Calculate(Goal goal, IReadOnlyList<GoalSessionRow> sessions, DateOnly today) =>
        goal.Type switch
        {
            GoalType.TrainingCount => CountGoal(
                InRange(sessions, goal.StartDate!.Value, goal.EndDate!.Value).Count(), goal.TargetValue!.Value, goal.EndDate.Value, today),
            GoalType.SparringRoundCount => CountGoal(
                InRange(sessions, goal.StartDate!.Value, goal.EndDate!.Value).Sum(s => s.Rounds), goal.TargetValue!.Value, goal.EndDate.Value, today),
            GoalType.CompetitionPrep => CompetitionPrep(goal, sessions, today),
            _ => Manual(goal, today)
        };

    private static GoalProgress CompetitionPrep(Goal goal, IReadOnlyList<GoalSessionRow> sessions, DateOnly today)
    {
        var competitionDate = goal.Competition!.Date;
        var count = InRange(sessions, goal.StartDate!.Value, competitionDate).Count();
        if (goal.TargetValue is { } target)
        {
            return CountGoal(count, target, competitionDate, today);
        }

        // Without a target the goal is achieved once the competition has taken place
        var state = today > competitionDate ? GoalState.Achieved : GoalState.InProgress;
        return new GoalProgress(count, null, state, DaysUntil(competitionDate, today));
    }

    private static GoalProgress Manual(Goal goal, DateOnly today)
    {
        var progress = goal.ManualProgressPercent!.Value / 100m;
        var daysRemaining = goal.EndDate is { } end ? DaysUntil(end, today) : (int?)null;
        return new GoalProgress(null, progress, State(progress, goal.EndDate, today), daysRemaining);
    }

    private static GoalProgress CountGoal(int count, int target, DateOnly end, DateOnly today)
    {
        var progress = Math.Min(1m, AnalyticsMath.Share(count, target));
        return new GoalProgress(count, progress, State(progress, end, today), DaysUntil(end, today));
    }

    // Achieved comes first, so a goal reached on time stays achieved after its end date
    private static GoalState State(decimal progress, DateOnly? end, DateOnly today) =>
        progress >= 1 ? GoalState.Achieved
        : today > end ? GoalState.Expired
        : GoalState.InProgress;

    private static IEnumerable<GoalSessionRow> InRange(IReadOnlyList<GoalSessionRow> sessions, DateOnly from, DateOnly to) =>
        sessions.Where(s => s.Date >= from && s.Date <= to);

    private static int DaysUntil(DateOnly end, DateOnly today) => Math.Max(0, end.DayNumber - today.DayNumber);
}
