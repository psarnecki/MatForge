using System.Globalization;
using FluentAssertions;
using MatForge.Application.Features.Goals;
using MatForge.Data.Entities;
using MatForge.Data.Enums;

namespace MatForge.UnitTests.Goals;

public class GoalCalculatorTests
{
    [Fact]
    public void GT05_training_count_is_in_progress_on_14_october()
    {
        var goal = CountGoal(GoalType.TrainingCount, "2026-10-01", "2026-10-31", target: 20);

        var progress = GoalCalculator.Calculate(goal, DailySessions("2026-10-01", 12), Date("2026-10-14"));

        progress.Should().Be(new GoalProgress(12, 0.6m, GoalState.InProgress, 17));
    }

    [Fact]
    public void GT05_training_count_is_expired_on_1_november()
    {
        var goal = CountGoal(GoalType.TrainingCount, "2026-10-01", "2026-10-31", target: 20);

        var progress = GoalCalculator.Calculate(goal, DailySessions("2026-10-01", 12), Date("2026-11-01"));

        progress.State.Should().Be(GoalState.Expired);
        progress.DaysRemaining.Should().Be(0);
    }

    [Fact]
    public void GT05_training_count_is_achieved_with_20_sessions_on_20_october()
    {
        var goal = CountGoal(GoalType.TrainingCount, "2026-10-01", "2026-10-31", target: 20);

        var progress = GoalCalculator.Calculate(goal, DailySessions("2026-10-01", 20), Date("2026-10-20"));

        progress.Progress.Should().Be(1m);
        progress.State.Should().Be(GoalState.Achieved);
    }

    [Fact]
    public void Training_count_includes_both_boundary_days_and_sessions_without_rounds()
    {
        var goal = CountGoal(GoalType.TrainingCount, "2026-10-01", "2026-10-31", target: 10);
        List<GoalSessionRow> sessions =
        [
            Session("2026-09-30", rounds: 5),
            Session("2026-10-01", rounds: 0),
            Session("2026-10-15", rounds: 3),
            Session("2026-10-31", rounds: 0),
            Session("2026-11-01", rounds: 5)
        ];

        var progress = GoalCalculator.Calculate(goal, sessions, Date("2026-10-20"));

        progress.CurrentValue.Should().Be(3);
        progress.Progress.Should().Be(0.3m);
    }

    [Fact]
    public void Sparring_round_count_sums_the_rounds_of_sessions_in_the_period()
    {
        var goal = CountGoal(GoalType.SparringRoundCount, "2026-10-01", "2026-10-31", target: 40);
        List<GoalSessionRow> sessions =
        [
            Session("2026-09-30", rounds: 6),
            Session("2026-10-01", rounds: 5),
            Session("2026-10-08", rounds: 0),
            Session("2026-10-31", rounds: 7),
            Session("2026-11-01", rounds: 6)
        ];

        var progress = GoalCalculator.Calculate(goal, sessions, Date("2026-10-20"));

        progress.Should().Be(new GoalProgress(12, 0.3m, GoalState.InProgress, 11));
    }

    [Fact]
    public void Progress_is_capped_at_1_when_the_target_is_exceeded()
    {
        var goal = CountGoal(GoalType.TrainingCount, "2026-10-01", "2026-10-31", target: 20);

        var progress = GoalCalculator.Calculate(goal, DailySessions("2026-10-01", 25), Date("2026-10-26"));

        progress.Should().Be(new GoalProgress(25, 1m, GoalState.Achieved, 5));
    }

    [Fact]
    public void Progress_is_a_share_rounded_to_4_decimals()
    {
        var goal = CountGoal(GoalType.TrainingCount, "2026-10-01", "2026-10-31", target: 3);

        var progress = GoalCalculator.Calculate(goal, DailySessions("2026-10-01", 2), Date("2026-10-20"));

        progress.Progress.Should().Be(0.6667m);
    }

    [Fact]
    public void Goal_ending_today_is_in_progress_with_0_days_remaining()
    {
        var goal = CountGoal(GoalType.TrainingCount, "2026-10-01", "2026-10-31", target: 20);

        var progress = GoalCalculator.Calculate(goal, DailySessions("2026-10-01", 12), Date("2026-10-31"));

        progress.State.Should().Be(GoalState.InProgress);
        progress.DaysRemaining.Should().Be(0);
    }

    [Fact]
    public void Goal_reached_on_time_stays_achieved_after_its_end_date()
    {
        var goal = CountGoal(GoalType.TrainingCount, "2026-10-01", "2026-10-31", target: 20);

        var progress = GoalCalculator.Calculate(goal, DailySessions("2026-10-01", 20), Date("2026-12-01"));

        progress.Should().Be(new GoalProgress(20, 1m, GoalState.Achieved, 0));
    }

    [Fact]
    public void Period_in_the_future_has_0_progress_and_counts_days_to_its_end()
    {
        var goal = CountGoal(GoalType.SparringRoundCount, "2026-12-01", "2026-12-31", target: 50);

        var progress = GoalCalculator.Calculate(goal, [Session("2026-11-27", rounds: 6)], Date("2026-11-28"));

        progress.Should().Be(new GoalProgress(0, 0m, GoalState.InProgress, 33));
    }

    [Fact]
    public void Competition_prep_counts_sessions_from_the_start_to_the_competition_date()
    {
        var goal = PrepGoal("2026-11-01", competitionDate: "2026-11-21", target: 10);
        List<GoalSessionRow> sessions =
        [
            Session("2026-10-31", rounds: 0),
            Session("2026-11-01", rounds: 0),
            Session("2026-11-10", rounds: 4),
            Session("2026-11-21", rounds: 0),
            Session("2026-11-22", rounds: 0)
        ];

        var progress = GoalCalculator.Calculate(goal, sessions, Date("2026-11-14"));

        progress.Should().Be(new GoalProgress(3, 0.3m, GoalState.InProgress, 7));
    }

    [Fact]
    public void Competition_prep_with_a_target_expires_after_the_competition_when_not_reached()
    {
        var goal = PrepGoal("2026-11-01", competitionDate: "2026-11-21", target: 10);

        var progress = GoalCalculator.Calculate(goal, DailySessions("2026-11-01", 4), Date("2026-11-22"));

        progress.Should().Be(new GoalProgress(4, 0.4m, GoalState.Expired, 0));
    }

    [Theory]
    [InlineData("2026-11-20", GoalState.InProgress, 1)]
    [InlineData("2026-11-21", GoalState.InProgress, 0)]
    [InlineData("2026-11-22", GoalState.Achieved, 0)]
    public void Competition_prep_without_a_target_has_no_progress_and_is_achieved_after_the_competition(
        string today, GoalState state, int daysRemaining)
    {
        var goal = PrepGoal("2026-11-01", competitionDate: "2026-11-21", target: null);

        var progress = GoalCalculator.Calculate(goal, DailySessions("2026-11-01", 5), Date(today));

        progress.Should().Be(new GoalProgress(5, null, state, daysRemaining));
    }

    [Fact]
    public void Competition_prep_starting_after_the_competition_date_counts_nothing()
    {
        var goal = PrepGoal("2026-11-25", competitionDate: "2026-11-21", target: 10);

        var progress = GoalCalculator.Calculate(goal, DailySessions("2026-11-15", 14), Date("2026-11-14"));

        progress.Should().Be(new GoalProgress(0, 0m, GoalState.InProgress, 7));
    }

    [Theory]
    [InlineData(0, "0", GoalState.InProgress)]
    [InlineData(40, "0.4", GoalState.InProgress)]
    [InlineData(100, "1", GoalState.Achieved)]
    public void Manual_goal_has_no_current_value_and_uses_the_percent(int percent, string expected, GoalState state)
    {
        var goal = ManualGoal(percent, endDate: "2026-12-31");

        var progress = GoalCalculator.Calculate(goal, DailySessions("2026-11-01", 5), Date("2026-11-28"));

        progress.Should().Be(new GoalProgress(null, decimal.Parse(expected, CultureInfo.InvariantCulture), state, 33));
    }

    [Theory]
    [InlineData(0, GoalState.Expired)]
    [InlineData(99, GoalState.Expired)]
    [InlineData(100, GoalState.Achieved)]
    public void Manual_goal_expires_after_its_end_date_unless_it_is_at_100_percent(int percent, GoalState state)
    {
        var goal = ManualGoal(percent, endDate: "2026-11-27");

        var progress = GoalCalculator.Calculate(goal, [], Date("2026-11-28"));

        progress.State.Should().Be(state);
        progress.DaysRemaining.Should().Be(0);
    }

    [Fact]
    public void Manual_goal_without_an_end_date_has_no_days_remaining_and_never_expires()
    {
        var goal = ManualGoal(40, endDate: null);

        var progress = GoalCalculator.Calculate(goal, [], Date("2030-01-01"));

        progress.Should().Be(new GoalProgress(null, 0.4m, GoalState.InProgress, null));
    }

    private static Goal CountGoal(GoalType type, string start, string end, int target) =>
        new() { Type = type, Title = "Goal", StartDate = Date(start), EndDate = Date(end), TargetValue = target };

    private static Goal PrepGoal(string start, string competitionDate, int? target) =>
        new()
        {
            Type = GoalType.CompetitionPrep, Title = "Prepare", StartDate = Date(start), TargetValue = target,
            Competition = new Competition { Name = "Open", Date = Date(competitionDate) }
        };

    private static Goal ManualGoal(int percent, string? endDate) =>
        new()
        {
            Type = GoalType.Manual, Title = "Learn", ManualProgressPercent = percent,
            EndDate = endDate == null ? null : Date(endDate)
        };

    // One session a day without rounds, starting on the given date
    private static List<GoalSessionRow> DailySessions(string first, int count) =>
        Enumerable.Range(0, count).Select(i => new GoalSessionRow(Date(first).AddDays(i), 0)).ToList();

    private static GoalSessionRow Session(string date, int rounds) => new(Date(date), rounds);

    private static DateOnly Date(string text) => DateOnly.Parse(text, CultureInfo.InvariantCulture);
}
