using FluentAssertions;
using MatForge.Application.Features.Goals;
using MatForge.Data.Enums;

namespace MatForge.UnitTests.Goals;

public class GoalRequestFieldsValidatorTests
{
    private static readonly DateOnly October1 = new(2026, 10, 1);
    private static readonly DateOnly October31 = new(2026, 10, 31);

    [Theory]
    [InlineData(GoalType.TrainingCount)]
    [InlineData(GoalType.SparringRoundCount)]
    public void Count_goal_with_a_period_and_a_target_passes(GoalType type)
    {
        Validate(Goal(type, October1, October31, target: 20)).Should().BeEmpty();
    }

    [Theory]
    [InlineData(GoalType.TrainingCount)]
    [InlineData(GoalType.SparringRoundCount)]
    public void Count_goal_without_a_start_date_fails_on_start_date(GoalType type)
    {
        Validate(Goal(type, null, October31, target: 20)).Should().Equal("StartDate");
    }

    [Theory]
    [InlineData(GoalType.TrainingCount)]
    [InlineData(GoalType.SparringRoundCount)]
    public void Count_goal_without_an_end_date_fails_on_end_date(GoalType type)
    {
        Validate(Goal(type, October1, null, target: 20)).Should().Equal("EndDate");
    }

    [Theory]
    [InlineData(GoalType.TrainingCount)]
    [InlineData(GoalType.SparringRoundCount)]
    public void Count_goal_without_a_target_fails_on_target_value(GoalType type)
    {
        Validate(Goal(type, October1, October31)).Should().Equal("TargetValue");
    }

    [Theory]
    [InlineData(GoalType.TrainingCount)]
    [InlineData(GoalType.SparringRoundCount)]
    public void Count_goal_with_a_competition_fails_on_competition_id(GoalType type)
    {
        Validate(Goal(type, October1, October31, target: 20, competitionId: 1)).Should().Equal("CompetitionId");
    }

    [Theory]
    [InlineData(GoalType.TrainingCount)]
    [InlineData(GoalType.SparringRoundCount)]
    public void Count_goal_with_a_progress_percent_fails_on_manual_progress_percent(GoalType type)
    {
        Validate(Goal(type, October1, October31, target: 20, percent: 50)).Should().Equal("ManualProgressPercent");
    }

    [Theory]
    [InlineData(20)]
    [InlineData(null)]
    public void Prep_goal_with_or_without_a_target_passes(int? target)
    {
        Validate(Goal(GoalType.CompetitionPrep, October1, target: target, competitionId: 1)).Should().BeEmpty();
    }

    [Fact]
    public void Prep_goal_without_a_start_date_fails_on_start_date()
    {
        Validate(Goal(GoalType.CompetitionPrep, competitionId: 1)).Should().Equal("StartDate");
    }

    [Fact]
    public void Prep_goal_without_a_competition_fails_on_competition_id()
    {
        Validate(Goal(GoalType.CompetitionPrep, October1)).Should().Equal("CompetitionId");
    }

    [Fact]
    public void Prep_goal_with_an_end_date_fails_once_on_end_date()
    {
        Validate(Goal(GoalType.CompetitionPrep, October31, new DateOnly(2026, 9, 1), competitionId: 1)).Should().Equal("EndDate");
    }

    [Fact]
    public void Prep_goal_with_a_progress_percent_fails_on_manual_progress_percent()
    {
        Validate(Goal(GoalType.CompetitionPrep, October1, competitionId: 1, percent: 50)).Should().Equal("ManualProgressPercent");
    }

    [Theory]
    [InlineData(false, false)]
    [InlineData(true, false)]
    [InlineData(false, true)]
    [InlineData(true, true)]
    public void Manual_goal_passes_with_or_without_dates(bool hasStart, bool hasEnd)
    {
        var goal = Goal(GoalType.Manual, hasStart ? October1 : null, hasEnd ? October31 : null, percent: 0);

        Validate(goal).Should().BeEmpty();
    }

    [Fact]
    public void Manual_goal_without_a_progress_percent_fails_on_manual_progress_percent()
    {
        Validate(Goal(GoalType.Manual)).Should().Equal("ManualProgressPercent");
    }

    [Fact]
    public void Manual_goal_with_a_target_fails_on_target_value()
    {
        Validate(Goal(GoalType.Manual, target: 20, percent: 40)).Should().Equal("TargetValue");
    }

    [Fact]
    public void Manual_goal_with_a_competition_fails_on_competition_id()
    {
        Validate(Goal(GoalType.Manual, competitionId: 1, percent: 40)).Should().Equal("CompetitionId");
    }

    [Theory]
    [InlineData(GoalType.TrainingCount, 20, null)]
    [InlineData(GoalType.SparringRoundCount, 20, null)]
    [InlineData(GoalType.Manual, null, 40)]
    public void End_date_before_the_start_date_fails_on_end_date(GoalType type, int? target, int? percent)
    {
        Validate(Goal(type, October31, October1, target, percent: percent)).Should().Equal("EndDate");
    }

    [Theory]
    [InlineData(GoalType.TrainingCount, 20, null)]
    [InlineData(GoalType.Manual, null, 40)]
    public void End_date_on_the_start_date_passes(GoalType type, int? target, int? percent)
    {
        Validate(Goal(type, October1, October1, target, percent: percent)).Should().BeEmpty();
    }

    private static List<string> Validate(GoalRequest request) =>
        new GoalRequestFieldsValidator().Validate(request).Errors.Select(e => e.PropertyName).ToList();

    private static GoalRequest Goal(GoalType type, DateOnly? start = null, DateOnly? end = null, int? target = null,
        int? competitionId = null, int? percent = null) =>
        new()
        {
            Type = type,
            Title = "Goal",
            StartDate = start,
            EndDate = end,
            TargetValue = target,
            CompetitionId = competitionId,
            ManualProgressPercent = percent
        };
}
