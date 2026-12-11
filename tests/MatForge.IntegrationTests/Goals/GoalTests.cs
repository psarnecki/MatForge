using System.Net;
using System.Net.Http.Json;
using System.Text.Json;
using System.Text.Json.Nodes;
using System.Text.Json.Serialization;
using FluentAssertions;
using MatForge.Application.Features.Goals;
using MatForge.Data.Entities;
using MatForge.Data.Enums;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace MatForge.IntegrationTests.Goals;

[Collection("Database")]
public class GoalTests(DatabaseFixture fixture)
{
    private static readonly JsonSerializerOptions Json = new(JsonSerializerDefaults.Web)
    {
        Converters = { new JsonStringEnumConverter() }
    };

    private static readonly DateOnly Today = DateOnly.FromDateTime(DateTime.Now);

    [Fact]
    public async Task Create_training_count_goal_returns_201_with_location_and_progress()
    {
        var user = await fixture.CreateLoggedInUserAsync();
        await AddSessionsAsync(user.Id, (Today.AddDays(-20), 0), (Today.AddDays(-5), 3), (Today.AddDays(-3), 0), (Today, 0));

        var response = await user.Client.PostAsJsonAsync("/api/goals",
            Count("TrainingCount", Today.AddDays(-10), Today.AddDays(10), 4, description: "Three times a week"));

        response.StatusCode.Should().Be(HttpStatusCode.Created);
        var goal = await response.Content.ReadFromJsonAsync<GoalDto>(Json);
        response.Headers.Location!.ToString().Should().Be($"/api/goals/{goal!.Id}");
        goal.Should().Be(new GoalDto(goal.Id, GoalType.TrainingCount, "Goal", "Three times a week",
            Today.AddDays(-10), Today.AddDays(10), 4, null, null, false, 3, 0.75m, GoalState.InProgress, 10));
    }

    [Fact]
    public async Task Sparring_round_goal_sums_the_rounds_of_the_users_own_sessions()
    {
        var user = await fixture.CreateLoggedInUserAsync();
        var other = await fixture.CreateLoggedInUserAsync();
        await AddSessionsAsync(user.Id, (Today.AddDays(-2), 5), (Today.AddDays(-1), 3), (Today.AddDays(-40), 6));
        await AddSessionsAsync(other.Id, (Today.AddDays(-2), 9));

        var goal = await CreateAsync(user, Count("SparringRoundCount", Today.AddDays(-7), Today, 16));

        goal.Should().BeEquivalentTo(new { CurrentValue = 8, Progress = 0.5m, State = GoalState.InProgress, DaysRemaining = 0 });
    }

    [Fact]
    public async Task Training_count_goal_ignores_the_sessions_of_another_user()
    {
        var user = await fixture.CreateLoggedInUserAsync();
        var other = await fixture.CreateLoggedInUserAsync();
        await AddSessionsAsync(other.Id, (Today, 0), (Today.AddDays(-1), 0));

        var goal = await CreateAsync(user, Count("TrainingCount", Today.AddDays(-7), Today.AddDays(7), 10));

        goal.CurrentValue.Should().Be(0);
        goal.Progress.Should().Be(0m);
    }

    [Fact]
    public async Task Competition_prep_goal_counts_sessions_up_to_the_competition()
    {
        var user = await fixture.CreateLoggedInUserAsync();
        var competitionId = await CreateCompetitionAsync(user, Today.AddDays(7));
        await AddSessionsAsync(user.Id, (Today.AddDays(-15), 0), (Today.AddDays(-3), 4), (Today, 0));

        var withoutTarget = await CreateAsync(user, Prep(competitionId, Today.AddDays(-10)));
        var withTarget = await CreateAsync(user, Prep(competitionId, Today.AddDays(-10), target: 8));

        withoutTarget.Should().BeEquivalentTo(new
        {
            CompetitionId = competitionId, EndDate = (DateOnly?)null, CurrentValue = 2, Progress = (decimal?)null,
            State = GoalState.InProgress, DaysRemaining = 7
        });
        withTarget.Should().BeEquivalentTo(new { CurrentValue = 2, Progress = 0.25m, State = GoalState.InProgress, DaysRemaining = 7 });
    }

    [Fact]
    public async Task Update_archives_the_goal_and_changes_the_manual_percent()
    {
        var user = await fixture.CreateLoggedInUserAsync();
        var created = await CreateAsync(user, Manual(30));

        var response = await user.Client.PutAsJsonAsync($"/api/goals/{created.Id}", Manual(100, archived: true));

        response.StatusCode.Should().Be(HttpStatusCode.OK);
        (await response.Content.ReadFromJsonAsync<GoalDto>(Json)).Should().BeEquivalentTo(new
        {
            created.Id, ManualProgressPercent = 100, IsArchived = true, Progress = 1m, State = GoalState.Achieved
        });
        (await ListAsync(user, "")).Should().BeEmpty();
    }

    [Fact]
    public async Task Competition_used_by_a_goal_cannot_be_deleted_until_the_goal_is_deleted()
    {
        var user = await fixture.CreateLoggedInUserAsync();
        var competitionId = await CreateCompetitionAsync(user, Today.AddDays(14));
        var goal = await CreateAsync(user, Prep(competitionId, Today, archived: true));

        var blocked = await user.Client.DeleteAsync($"/api/competitions/{competitionId}");

        blocked.StatusCode.Should().Be(HttpStatusCode.Conflict);
        (await blocked.Content.ReadFromJsonAsync<ProblemDetails>())!.Detail
            .Should().Be("\"Goal Cup\" is used by a goal. Change or delete that goal first.");

        (await user.Client.DeleteAsync($"/api/goals/{goal.Id}")).StatusCode.Should().Be(HttpStatusCode.NoContent);
        (await user.Client.DeleteAsync($"/api/competitions/{competitionId}")).StatusCode.Should().Be(HttpStatusCode.NoContent);
    }

    [Fact]
    public async Task Other_user_cannot_list_read_update_or_delete_a_goal()
    {
        var userA = await fixture.CreateLoggedInUserAsync();
        var userB = await fixture.CreateLoggedInUserAsync();
        var competitionId = await CreateCompetitionAsync(userA, Today.AddDays(10));
        var created = await CreateAsync(userA, Prep(competitionId, Today, target: 5));

        (await ListAsync(userB, "?includeArchived=true")).Should().BeEmpty();
        (await userB.Client.GetAsync($"/api/goals/{created.Id}")).StatusCode.Should().Be(HttpStatusCode.NotFound);
        (await userB.Client.PutAsJsonAsync($"/api/goals/{created.Id}", Manual(10))).StatusCode.Should().Be(HttpStatusCode.NotFound);
        (await userB.Client.DeleteAsync($"/api/goals/{created.Id}")).StatusCode.Should().Be(HttpStatusCode.NotFound);

        (await GetAsync(userA, created.Id)).Should().Be(created);
    }

    [Fact]
    public async Task Goal_with_another_users_competition_returns_400_on_competition_id()
    {
        var userA = await fixture.CreateLoggedInUserAsync();
        var userB = await fixture.CreateLoggedInUserAsync();
        var competitionId = await CreateCompetitionAsync(userA, Today.AddDays(10));

        var response = await userB.Client.PostAsJsonAsync("/api/goals", Prep(competitionId, Today));

        await ExpectValidationErrorAsync(response, "competitionId");
    }

    private static object Count(string type, DateOnly start, DateOnly end, int target, string? description = null) =>
        new { type, title = "Goal", description, startDate = start, endDate = end, targetValue = target };

    private static object Prep(int competitionId, DateOnly start, int? target = null, bool archived = false) =>
        new { type = "CompetitionPrep", title = "Goal", startDate = start, targetValue = target, competitionId, isArchived = archived };

    private static object Manual(int percent, DateOnly? end = null, bool archived = false) =>
        new { type = "Manual", title = "Goal", endDate = end, manualProgressPercent = percent, isArchived = archived };

    private static async Task ExpectValidationErrorAsync(HttpResponseMessage response, string key)
    {
        response.StatusCode.Should().Be(HttpStatusCode.BadRequest);
        (await response.Content.ReadFromJsonAsync<ValidationProblemDetails>())!.Errors.Keys.Should().Equal(key);
    }

    private static async Task<GoalDto> CreateAsync(LoggedInUser user, object body)
    {
        var response = await user.Client.PostAsJsonAsync("/api/goals", body);
        response.StatusCode.Should().Be(HttpStatusCode.Created);
        return (await response.Content.ReadFromJsonAsync<GoalDto>(Json))!;
    }

    private static async Task<GoalDto> GetAsync(LoggedInUser user, int id) =>
        (await user.Client.GetFromJsonAsync<GoalDto>($"/api/goals/{id}", Json))!;

    private static async Task<List<GoalDto>> ListAsync(LoggedInUser user, string query) =>
        (await user.Client.GetFromJsonAsync<List<GoalDto>>($"/api/goals{query}", Json))!;

    private async Task<int> CreateCompetitionAsync(LoggedInUser user, DateOnly date)
    {
        await using var db = fixture.CreateDbContext();
        var gi = await db.DisciplineFormats.SingleAsync(f => f.Discipline.Code == "bjj" && f.Code == "gi");
        var response = await user.Client.PostAsJsonAsync("/api/competitions",
            new { name = "Goal Cup", date, disciplineId = gi.DisciplineId, formatId = gi.Id, fights = Array.Empty<object>() });
        response.StatusCode.Should().Be(HttpStatusCode.Created);
        return (await response.Content.ReadFromJsonAsync<JsonObject>())!["id"]!.GetValue<int>();
    }

    // Adds BJJ sparring sessions directly in the database, each with the given number of won rounds
    private async Task AddSessionsAsync(Guid userId, params (DateOnly Date, int Rounds)[] sessions)
    {
        await using var db = fixture.CreateDbContext();
        var gi = await db.DisciplineFormats.SingleAsync(f => f.Discipline.Code == "bjj" && f.Code == "gi");
        var sparring = await db.TrainingCharacters.SingleAsync(c => c.Code == "sparring");
        db.TrainingSessions.AddRange(sessions.Select(s => new TrainingSession
        {
            UserId = userId, Date = s.Date, Kind = SessionKind.Grappling, DurationMinutes = 60, Feeling = 3,
            DisciplineId = gi.DisciplineId, FormatId = gi.Id, CharacterId = sparring.Id, CreatedAtUtc = DateTime.UtcNow,
            Rounds = Enumerable.Range(1, s.Rounds).Select(order => new SparringRound { Order = order, Result = RoundResult.Win }).ToList()
        }));
        await db.SaveChangesAsync();
    }
}
