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
    public async Task Manual_goal_returns_its_percent_as_progress()
    {
        var user = await fixture.CreateLoggedInUserAsync();

        var goal = await CreateAsync(user, Manual(40));

        goal.Should().BeEquivalentTo(new
        {
            Type = GoalType.Manual, StartDate = (DateOnly?)null, EndDate = (DateOnly?)null, ManualProgressPercent = 40,
            CurrentValue = (int?)null, Progress = 0.4m, State = GoalState.InProgress, DaysRemaining = (int?)null
        });
    }

    [Fact]
    public async Task List_hides_archived_goals_unless_they_are_requested()
    {
        var user = await fixture.CreateLoggedInUserAsync();
        var active = await CreateAsync(user, Manual(10));
        var archived = await CreateAsync(user, Manual(20, archived: true));

        (await ListAsync(user, "")).Select(g => g.Id).Should().Equal(active.Id);
        (await ListAsync(user, "?includeArchived=false")).Select(g => g.Id).Should().Equal(active.Id);
        (await ListAsync(user, "?includeArchived=true")).Select(g => g.Id).Should().BeEquivalentTo([active.Id, archived.Id]);
    }

    [Fact]
    public async Task List_is_ordered_by_state_then_end_date_with_no_end_date_last_then_id()
    {
        var user = await fixture.CreateLoggedInUserAsync();
        var competitionId = await CreateCompetitionAsync(user, Today.AddDays(5));

        var inProgressIn20Days = await CreateAsync(user, Count("TrainingCount", Today.AddDays(-1), Today.AddDays(20), 5));
        var inProgressNoEnd = await CreateAsync(user, Manual(10));
        var prepIn5Days = await CreateAsync(user, Prep(competitionId, Today.AddDays(-10)));
        var achievedIn3Days = await CreateAsync(user, Manual(100, end: Today.AddDays(3)));
        var expired10DaysAgo = await CreateAsync(user, Count("TrainingCount", Today.AddDays(-30), Today.AddDays(-10), 5));
        var laterInProgressIn20Days = await CreateAsync(user, Manual(20, end: Today.AddDays(20)));
        var expired2DaysAgo = await CreateAsync(user, Manual(0, end: Today.AddDays(-2)));
        var achievedNoEnd = await CreateAsync(user, Manual(100));
        var achieved5DaysAgo = await CreateAsync(user, Manual(100, end: Today.AddDays(-5)));

        var goals = await ListAsync(user, "");

        goals.Select(g => g.Id).Should().Equal(
            prepIn5Days.Id, inProgressIn20Days.Id, laterInProgressIn20Days.Id, inProgressNoEnd.Id,
            achievedIn3Days.Id, achieved5DaysAgo.Id, achievedNoEnd.Id,
            expired2DaysAgo.Id, expired10DaysAgo.Id);
        goals.Select(g => g.State).Should().Equal(
            GoalState.InProgress, GoalState.InProgress, GoalState.InProgress, GoalState.InProgress,
            GoalState.Achieved, GoalState.Achieved, GoalState.Achieved,
            GoalState.Expired, GoalState.Expired);
    }

    [Fact]
    public async Task Get_returns_the_goal_also_when_it_is_archived()
    {
        var user = await fixture.CreateLoggedInUserAsync();
        var created = await CreateAsync(user, Manual(30, archived: true));

        var goal = await GetAsync(user, created.Id);

        goal.Should().Be(created);
        goal.IsArchived.Should().BeTrue();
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
    public async Task Update_can_change_the_type_and_clears_the_old_fields()
    {
        var user = await fixture.CreateLoggedInUserAsync();
        await AddSessionsAsync(user.Id, (Today, 2));
        var created = await CreateAsync(user, Manual(30, end: Today.AddDays(5)));

        var response = await user.Client.PutAsJsonAsync($"/api/goals/{created.Id}",
            Count("SparringRoundCount", Today.AddDays(-1), Today.AddDays(5), 10));

        response.StatusCode.Should().Be(HttpStatusCode.OK);
        (await GetAsync(user, created.Id)).Should().Be(new GoalDto(created.Id, GoalType.SparringRoundCount, "Goal", null,
            Today.AddDays(-1), Today.AddDays(5), 10, null, null, false, 2, 0.2m, GoalState.InProgress, 5));
    }

    [Fact]
    public async Task Delete_returns_204_and_removes_the_goal()
    {
        var user = await fixture.CreateLoggedInUserAsync();
        var created = await CreateAsync(user, Manual(30));

        var response = await user.Client.DeleteAsync($"/api/goals/{created.Id}");

        response.StatusCode.Should().Be(HttpStatusCode.NoContent);
        (await user.Client.GetAsync($"/api/goals/{created.Id}")).StatusCode.Should().Be(HttpStatusCode.NotFound);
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

    [Theory]
    [InlineData("title", 150)]
    [InlineData("description", 1000)]
    public async Task Too_long_text_returns_400_and_the_limit_is_saved(string field, int maxLength)
    {
        var user = await fixture.CreateLoggedInUserAsync();

        var response = await user.Client.PostAsJsonAsync("/api/goals", With(Manual(10), field, new string('x', maxLength + 1)));

        await ExpectValidationErrorAsync(response, field);
        await CreateAsync(user, With(Manual(10), field, new string('x', maxLength)));
    }

    [Theory]
    [InlineData(0)]
    [InlineData(10001)]
    public async Task Target_out_of_range_returns_400(int target)
    {
        var user = await fixture.CreateLoggedInUserAsync();

        var response = await user.Client.PostAsJsonAsync("/api/goals", Count("TrainingCount", Today, Today.AddDays(7), target));

        await ExpectValidationErrorAsync(response, "targetValue");
    }

    [Theory]
    [InlineData(1)]
    [InlineData(10000)]
    public async Task Target_at_the_limit_is_saved(int target)
    {
        var user = await fixture.CreateLoggedInUserAsync();

        var goal = await CreateAsync(user, Count("TrainingCount", Today, Today.AddDays(7), target));

        goal.TargetValue.Should().Be(target);
    }

    [Theory]
    [InlineData(-1)]
    [InlineData(101)]
    public async Task Manual_percent_out_of_range_returns_400(int percent)
    {
        var user = await fixture.CreateLoggedInUserAsync();

        var response = await user.Client.PostAsJsonAsync("/api/goals", Manual(percent));

        await ExpectValidationErrorAsync(response, "manualProgressPercent");
    }

    [Theory]
    [InlineData("type")]
    [InlineData("title")]
    public async Task Missing_required_field_returns_400(string field)
    {
        var user = await fixture.CreateLoggedInUserAsync();
        var body = With(Manual(10), field, null);
        body.Remove(field);

        var response = await user.Client.PostAsJsonAsync("/api/goals", body);

        await ExpectValidationErrorAsync(response, field);
    }

    [Fact]
    public async Task Blank_title_returns_400()
    {
        var user = await fixture.CreateLoggedInUserAsync();

        var response = await user.Client.PostAsJsonAsync("/api/goals", With(Manual(10), "title", "  "));

        await ExpectValidationErrorAsync(response, "title");
    }

    [Theory]
    [InlineData("\"Weekly\"")]
    [InlineData("0")]
    public async Task Invalid_type_returns_400(string json)
    {
        var user = await fixture.CreateLoggedInUserAsync();

        var response = await user.Client.PostAsJsonAsync("/api/goals", With(Manual(10), "type", JsonNode.Parse(json)));

        response.StatusCode.Should().Be(HttpStatusCode.BadRequest);
        (await response.Content.ReadFromJsonAsync<ValidationProblemDetails>())!.Errors.Keys.Should().Contain("$.type");
    }

    [Fact]
    public async Task Fields_of_another_type_return_400_on_the_field()
    {
        var user = await fixture.CreateLoggedInUserAsync();

        var response = await user.Client.PostAsJsonAsync("/api/goals", With(Manual(10), "targetValue", 5));

        await ExpectValidationErrorAsync(response, "targetValue");
    }

    [Fact]
    public async Task Update_runs_the_same_validation()
    {
        var user = await fixture.CreateLoggedInUserAsync();
        var created = await CreateAsync(user, Manual(10));

        var response = await user.Client.PutAsJsonAsync($"/api/goals/{created.Id}",
            Count("TrainingCount", Today.AddDays(7), Today, 5));

        await ExpectValidationErrorAsync(response, "endDate");
    }

    [Fact]
    public async Task Unknown_goal_returns_404()
    {
        var user = await fixture.CreateLoggedInUserAsync();

        (await user.Client.GetAsync("/api/goals/0")).StatusCode.Should().Be(HttpStatusCode.NotFound);
        (await user.Client.PutAsJsonAsync("/api/goals/0", Manual(10))).StatusCode.Should().Be(HttpStatusCode.NotFound);
        (await user.Client.DeleteAsync("/api/goals/0")).StatusCode.Should().Be(HttpStatusCode.NotFound);
    }

    [Fact]
    public async Task Requests_without_login_return_401()
    {
        var client = fixture.ApiFactory.CreateClient();

        (await client.GetAsync("/api/goals")).StatusCode.Should().Be(HttpStatusCode.Unauthorized);
        (await client.GetAsync("/api/goals/1")).StatusCode.Should().Be(HttpStatusCode.Unauthorized);
        (await client.PostAsJsonAsync("/api/goals", Manual(10))).StatusCode.Should().Be(HttpStatusCode.Unauthorized);
        (await client.PutAsJsonAsync("/api/goals/1", Manual(10))).StatusCode.Should().Be(HttpStatusCode.Unauthorized);
        (await client.DeleteAsync("/api/goals/1")).StatusCode.Should().Be(HttpStatusCode.Unauthorized);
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

    private static JsonObject With(object body, string field, JsonNode? value)
    {
        var json = JsonSerializer.SerializeToNode(body)!.AsObject();
        json[field] = value;
        return json;
    }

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
