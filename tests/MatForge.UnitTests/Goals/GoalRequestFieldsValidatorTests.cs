using FluentAssertions;
using MatForge.Application.Features.Goals;
using MatForge.Data.Enums;

namespace MatForge.UnitTests.Goals;

public class GoalRequestFieldsValidatorTests
{
    private static readonly DateOnly October1 = new(2026, 10, 1);
    private static readonly DateOnly October31 = new(2026, 10, 31);

    // The fields required by each type
    private static readonly Dictionary<GoalType, string[]> Required = new()
    {
        [GoalType.TrainingCount] = ["StartDate", "EndDate", "TargetValue"],
        [GoalType.CompetitionPrep] = ["StartDate", "CompetitionId"],
        [GoalType.Manual] = ["ManualProgressPercent"]
    };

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

    [Theory]
    [InlineData(GoalType.TrainingCount, "StartDate")]
    [InlineData(GoalType.TrainingCount, "EndDate")]
    [InlineData(GoalType.TrainingCount, "TargetValue")]
    [InlineData(GoalType.CompetitionPrep, "StartDate")]
    [InlineData(GoalType.CompetitionPrep, "CompetitionId")]
    [InlineData(GoalType.Manual, "ManualProgressPercent")]
    public void Missing_field_of_the_type_fails_on_it(GoalType type, string field)
    {
        Validate(GoalWith(type, [..Required[type].Where(f => f != field)])).Should().Equal(field);
    }

    [Theory]
    [InlineData(GoalType.Manual, "TargetValue")]
    [InlineData(GoalType.TrainingCount, "CompetitionId")]
    [InlineData(GoalType.TrainingCount, "ManualProgressPercent")]
    public void Field_of_another_type_fails_on_it(GoalType type, string field)
    {
        Validate(GoalWith(type, [..Required[type], field])).Should().Equal(field);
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

    // A goal with the named fields set to valid values and every other field empty
    private static GoalRequest GoalWith(GoalType type, string[] fields) =>
        Goal(type,
            start: fields.Contains("StartDate") ? October1 : null,
            end: fields.Contains("EndDate") ? October31 : null,
            target: fields.Contains("TargetValue") ? 20 : null,
            competitionId: fields.Contains("CompetitionId") ? 1 : null,
            percent: fields.Contains("ManualProgressPercent") ? 40 : null);
}
