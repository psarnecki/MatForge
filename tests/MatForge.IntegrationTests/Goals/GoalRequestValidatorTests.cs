using FluentAssertions;
using MatForge.Application.Features.Goals;
using MatForge.Data.Enums;
using Microsoft.EntityFrameworkCore;

namespace MatForge.IntegrationTests.Goals;

// Runs the validator directly against the container database (no HTTP)
[Collection("Database")]
public class GoalRequestValidatorTests(DatabaseFixture fixture)
{
    private const int UnknownId = 0;

    // TestData gives every user one competition on this date
    private static readonly DateOnly CompetitionDate = new(2026, 9, 12);

    [Fact]
    public async Task Prep_goal_with_own_competition_passes()
    {
        var (ownerId, competitionId) = await AddUserWithCompetitionAsync();

        var errors = await ValidateAsync(Prep(competitionId, CompetitionDate.AddDays(-30)), ownerId);

        errors.Should().BeEmpty();
    }

    [Fact]
    public async Task Prep_goal_starting_on_the_competition_date_passes()
    {
        var (ownerId, competitionId) = await AddUserWithCompetitionAsync();

        var errors = await ValidateAsync(Prep(competitionId, CompetitionDate), ownerId);

        errors.Should().BeEmpty();
    }

    [Fact]
    public async Task Prep_goal_starting_after_the_competition_date_fails_on_start_date()
    {
        var (ownerId, competitionId) = await AddUserWithCompetitionAsync();

        var errors = await ValidateAsync(Prep(competitionId, CompetitionDate.AddDays(1)), ownerId);

        errors.Should().Equal("StartDate");
    }

    [Fact]
    public async Task Unknown_competition_fails_on_competition_id()
    {
        var errors = await ValidateAsync(Prep(UnknownId, CompetitionDate), Guid.NewGuid());

        errors.Should().Equal("CompetitionId");
    }

    [Fact]
    public async Task Competition_of_another_user_fails_on_competition_id()
    {
        var (_, competitionId) = await AddUserWithCompetitionAsync();

        var errors = await ValidateAsync(Prep(competitionId, CompetitionDate), Guid.NewGuid());

        errors.Should().Equal("CompetitionId");
    }

    [Fact]
    public async Task Competition_of_another_user_gets_the_same_message_as_an_unknown_competition()
    {
        var (_, competitionId) = await AddUserWithCompetitionAsync();
        var otherUserId = Guid.NewGuid();

        var foreignCompetition = await ValidateMessagesAsync(Prep(competitionId, CompetitionDate), otherUserId);
        var unknownCompetition = await ValidateMessagesAsync(Prep(UnknownId, CompetitionDate), otherUserId);

        foreignCompetition.Should().Equal(unknownCompetition);
    }

    [Fact]
    public async Task Competition_on_another_goal_type_fails_only_on_the_field_rule()
    {
        var (ownerId, competitionId) = await AddUserWithCompetitionAsync();
        var request = new GoalRequest
        {
            Type = GoalType.TrainingCount, Title = "Train", StartDate = CompetitionDate.AddDays(1),
            EndDate = CompetitionDate.AddDays(30), TargetValue = 20, CompetitionId = competitionId
        };

        var errors = await ValidateMessagesAsync(request, ownerId);

        errors.Should().Equal("Only a competition goal has a competition.");
    }

    [Fact]
    public async Task Field_rules_run_as_part_of_this_validator()
    {
        var request = new GoalRequest { Type = GoalType.Manual, Title = "Learn" };

        var errors = await ValidateAsync(request, Guid.NewGuid());

        errors.Should().Equal("ManualProgressPercent");
    }

    private static GoalRequest Prep(int competitionId, DateOnly start) =>
        new() { Type = GoalType.CompetitionPrep, Title = "Prepare", StartDate = start, CompetitionId = competitionId };

    private async Task<List<string>> ValidateAsync(GoalRequest request, Guid userId)
    {
        await using var db = fixture.CreateDbContext(userId);
        var result = await new GoalRequestValidator(db).ValidateAsync(request);
        return result.Errors.Select(e => e.PropertyName).ToList();
    }

    private async Task<List<string>> ValidateMessagesAsync(GoalRequest request, Guid userId)
    {
        await using var db = fixture.CreateDbContext(userId);
        var result = await new GoalRequestValidator(db).ValidateAsync(request);
        return result.Errors.Select(e => e.ErrorMessage).ToList();
    }

    private async Task<(Guid OwnerId, int CompetitionId)> AddUserWithCompetitionAsync()
    {
        var ownerId = Guid.NewGuid();
        await using var db = fixture.CreateDbContext();
        await TestData.AddUserWithFullDataAsync(db, ownerId);
        var competitionId = await db.Competitions.IgnoreQueryFilters()
            .Where(c => c.UserId == ownerId)
            .Select(c => c.Id)
            .SingleAsync();
        return (ownerId, competitionId);
    }
}
