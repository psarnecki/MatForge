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
    public void Count_goal_with_a_period_and_a_target_passes(GoalType type)
    {
        Validate(Goal(type, October1, October31, target: 20)).Should().BeEmpty();
    }

    [Fact]
    public void Prep_goal_with_an_end_date_fails_once_on_end_date()
    {
        Validate(Goal(GoalType.CompetitionPrep, October31, new DateOnly(2026, 9, 1), competitionId: 1)).Should().Equal("EndDate");
    }

    [Theory]
    [InlineData(GoalType.TrainingCount, 20, null)]
    [InlineData(GoalType.Manual, null, 40)]
    public void End_date_before_the_start_date_fails_on_end_date(GoalType type, int? target, int? percent)
    {
        Validate(Goal(type, October31, October1, target, percent: percent)).Should().Equal("EndDate");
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
