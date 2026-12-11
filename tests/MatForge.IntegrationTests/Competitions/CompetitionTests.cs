using System.Net;
using System.Net.Http.Json;
using System.Text.Json;
using System.Text.Json.Serialization;
using FluentAssertions;
using MatForge.Application.Features.Competitions;
using MatForge.Data.Entities;
using MatForge.Data.Enums;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace MatForge.IntegrationTests.Competitions;

[Collection("Database")]
public class CompetitionTests(DatabaseFixture fixture)
{
    private static readonly JsonSerializerOptions Json = new(JsonSerializerDefaults.Web)
    {
        Converters = { new JsonStringEnumConverter() }
    };

    [Fact]
    public async Task Create_returns_201_with_location_and_the_competition()
    {
        var user = await fixture.CreateLoggedInUserAsync();
        var ids = await IdsAsync();

        var response = await user.Client.PostAsJsonAsync("/api/competitions", Full(ids, fights:
        [
            new { opponentName = (string?)"J. Kowalski", result = "Win", method = (string?)"Submission",
                techniqueId = (int?)ids.Armbar, durationSeconds = (int?)212, notes = (string?)"Tight" },
            Fight("Loss", "Points", durationSeconds: 360),
            Fight("Draw")
        ]));

        response.StatusCode.Should().Be(HttpStatusCode.Created);
        var competition = await response.Content.ReadFromJsonAsync<CompetitionDto>(Json);
        response.Headers.Location!.ToString().Should().Be($"/api/competitions/{competition!.Id}");
        competition.Should().BeEquivalentTo(new
        {
            Name = "Warsaw Open",
            Date = new DateOnly(2026, 9, 12),
            Location = "Warsaw",
            DisciplineId = ids.Bjj,
            FormatId = ids.NoGi,
            AgeCategory = "Adult",
            SkillLevel = "Blue",
            WeightCategory = "-82.3 kg",
            Place = 2,
            ResultNote = "Lost in the final",
            Notes = "Good day."
        });
        competition.Fights.Should().Equal(
            new FightDto("J. Kowalski", FightResult.Win, FightMethod.Submission, ids.Armbar, 212, "Tight"),
            new FightDto(null, FightResult.Loss, FightMethod.Points, null, 360, null),
            new FightDto(null, FightResult.Draw, null, null, null, null));
    }

    [Fact]
    public async Task Update_replaces_fights_and_renumbers()
    {
        var user = await fixture.CreateLoggedInUserAsync();
        var ids = await IdsAsync();
        var created = await CreateAsync(user, Minimal(ids, fights:
            [Fight("Win", "Points", opponent: "A"), Fight("Loss", "Points", opponent: "B"), Fight("Win", "Points", opponent: "C")]));

        var response = await user.Client.PutAsJsonAsync($"/api/competitions/{created.Id}", Minimal(ids, fights:
            [Fight("Win", "Points", opponent: "C"), Fight("Win", "Points", opponent: "A")]));

        response.StatusCode.Should().Be(HttpStatusCode.OK);
        (await GetAsync(user, created.Id)).Fights.Select(f => f.OpponentName).Should().Equal("C", "A");
        (await StoredOrdersAsync(created.Id)).Should().Equal(1, 2);
    }

    [Fact]
    public async Task Delete_returns_204_and_removes_the_fights()
    {
        var user = await fixture.CreateLoggedInUserAsync();
        var ids = await IdsAsync();
        var created = await CreateAsync(user, Minimal(ids, fights: [Fight("Win", "Points"), Fight("Draw")]));

        var response = await user.Client.DeleteAsync($"/api/competitions/{created.Id}");

        response.StatusCode.Should().Be(HttpStatusCode.NoContent);
        (await user.Client.GetAsync($"/api/competitions/{created.Id}")).StatusCode.Should().Be(HttpStatusCode.NotFound);
        (await StoredOrdersAsync(created.Id)).Should().BeEmpty();
    }

    [Fact]
    public async Task Delete_of_competition_used_by_a_goal_returns_409()
    {
        var user = await fixture.CreateLoggedInUserAsync();
        var ids = await IdsAsync();
        var created = await CreateAsync(user, Minimal(ids, fights: [Fight("Win", "Points")]));
        await using (var db = fixture.CreateDbContext())
        {
            db.Goals.Add(new Goal
            {
                UserId = user.Id, Type = GoalType.CompetitionPrep, Title = "Prepare", CompetitionId = created.Id,
                StartDate = new DateOnly(2026, 8, 1), CreatedAtUtc = DateTime.UtcNow
            });
            await db.SaveChangesAsync();
        }

        var response = await user.Client.DeleteAsync($"/api/competitions/{created.Id}");

        response.StatusCode.Should().Be(HttpStatusCode.Conflict);
        (await response.Content.ReadFromJsonAsync<ProblemDetails>())!.Detail.Should().Contain("Local Cup");
        (await GetAsync(user, created.Id)).Fights.Should().HaveCount(1);
    }

    [Theory]
    [InlineData("from=2026-05-10&to=2026-05-20", new[] { "2026-05-20", "2026-05-10" })]
    public async Task List_filters_by_the_optional_dates_including_both_boundaries(string query, string[] expectedDates)
    {
        var user = await fixture.CreateLoggedInUserAsync();
        var ids = await IdsAsync();
        foreach (var date in new[] { "2026-05-09", "2026-05-10", "2026-05-20", "2026-05-21" })
        {
            await CreateAsync(user, Minimal(ids, date: date));
        }

        var competitions = await ListAsync(user, query);

        competitions.Select(c => c.Date.ToString("yyyy-MM-dd")).Should().Equal(expectedDates);
    }

    [Fact]
    public async Task List_with_to_before_from_returns_400_on_to()
    {
        var user = await fixture.CreateLoggedInUserAsync();

        var response = await user.Client.GetAsync("/api/competitions?from=2026-05-10&to=2026-05-09");

        await ExpectValidationErrorAsync(response, "to");
    }

    [Fact]
    public async Task Null_fight_returns_400_on_its_index()
    {
        var user = await fixture.CreateLoggedInUserAsync();
        var ids = await IdsAsync();

        var response = await user.Client.PostAsJsonAsync("/api/competitions", Minimal(ids, fights: [Fight("Draw"), null!]));

        await ExpectValidationErrorAsync(response, "fights[1]");
    }

    [Fact]
    public async Task Technique_not_offered_in_the_discipline_returns_400_on_its_fight()
    {
        var user = await fixture.CreateLoggedInUserAsync();
        var ids = await IdsAsync();

        var response = await user.Client.PostAsJsonAsync("/api/competitions",
            Minimal(ids, fights: [Fight("Win", "Submission", ids.Armbar), Fight("Win", "Pin", ids.PinFall)]));

        await ExpectValidationErrorAsync(response, "fights[1].techniqueId");
    }

    [Fact]
    public async Task Thirty_fights_are_saved_in_order()
    {
        var user = await fixture.CreateLoggedInUserAsync();
        var ids = await IdsAsync();
        var names = Enumerable.Range(1, 30).Select(i => $"Opponent {i}").ToList();
        var reversedNames = Enumerable.Reverse(names).ToList();

        var created = await CreateAsync(user, Minimal(ids, fights: [..names.Select(n => Fight("Win", "Points", opponent: n))]));

        created.Fights.Select(f => f.OpponentName).Should().Equal(names);
        (await GetAsync(user, created.Id)).Fights.Select(f => f.OpponentName).Should().Equal(names);

        var response = await user.Client.PutAsJsonAsync($"/api/competitions/{created.Id}",
            Minimal(ids, fights: [..reversedNames.Select(n => Fight("Loss", "Decision", opponent: n))]));

        response.StatusCode.Should().Be(HttpStatusCode.OK);
        (await GetAsync(user, created.Id)).Fights.Select(f => f.OpponentName).Should().Equal(reversedNames);
        (await StoredOrdersAsync(created.Id)).Should().Equal(Enumerable.Range(1, 30));
    }

    [Fact]
    public async Task Thirty_one_fights_return_400()
    {
        var user = await fixture.CreateLoggedInUserAsync();
        var ids = await IdsAsync();

        var response = await user.Client.PostAsJsonAsync("/api/competitions",
            Minimal(ids, fights: [..Enumerable.Range(0, 31).Select(_ => Fight("Draw"))]));

        await ExpectValidationErrorAsync(response, "fights");
    }

    [Fact]
    public async Task Unknown_competition_returns_404()
    {
        var user = await fixture.CreateLoggedInUserAsync();
        var ids = await IdsAsync();

        (await user.Client.GetAsync("/api/competitions/0")).StatusCode.Should().Be(HttpStatusCode.NotFound);
        (await user.Client.PutAsJsonAsync("/api/competitions/0", Minimal(ids))).StatusCode.Should().Be(HttpStatusCode.NotFound);
        (await user.Client.DeleteAsync("/api/competitions/0")).StatusCode.Should().Be(HttpStatusCode.NotFound);
    }

    [Fact]
    public async Task Requests_without_login_return_401()
    {
        var client = fixture.ApiFactory.CreateClient();
        var ids = await IdsAsync();

        (await client.GetAsync("/api/competitions")).StatusCode.Should().Be(HttpStatusCode.Unauthorized);
        (await client.GetAsync("/api/competitions/1")).StatusCode.Should().Be(HttpStatusCode.Unauthorized);
        (await client.PostAsJsonAsync("/api/competitions", Minimal(ids))).StatusCode.Should().Be(HttpStatusCode.Unauthorized);
        (await client.PutAsJsonAsync("/api/competitions/1", Minimal(ids))).StatusCode.Should().Be(HttpStatusCode.Unauthorized);
        (await client.DeleteAsync("/api/competitions/1")).StatusCode.Should().Be(HttpStatusCode.Unauthorized);
    }

    [Fact]
    public async Task Other_user_cannot_list_read_update_or_delete_a_competition()
    {
        var userA = await fixture.CreateLoggedInUserAsync();
        var userB = await fixture.CreateLoggedInUserAsync();
        var ids = await IdsAsync();
        var created = await CreateAsync(userA, Full(ids, fights: [Fight("Win", "Submission", ids.Armbar)]));

        (await ListAsync(userB, "")).Should().BeEmpty();
        (await userB.Client.GetAsync($"/api/competitions/{created.Id}")).StatusCode.Should().Be(HttpStatusCode.NotFound);
        (await userB.Client.PutAsJsonAsync($"/api/competitions/{created.Id}", Minimal(ids))).StatusCode.Should().Be(HttpStatusCode.NotFound);
        (await userB.Client.DeleteAsync($"/api/competitions/{created.Id}")).StatusCode.Should().Be(HttpStatusCode.NotFound);

        (await GetAsync(userA, created.Id)).Should().BeEquivalentTo(created);
        (await ListAsync(userA, "")).Select(c => c.Id).Should().Equal(created.Id);
    }

    private static object Fight(string result, string? method = null, int? techniqueId = null, int? durationSeconds = null,
        string? opponent = null) =>
        new { opponentName = opponent, result, method, techniqueId, durationSeconds, notes = (string?)null };

    private static object Full(DictionaryIds ids, object[]? fights = null) =>
        new
        {
            name = "Warsaw Open",
            date = "2026-09-12",
            location = "Warsaw",
            disciplineId = ids.Bjj,
            formatId = ids.NoGi,
            ageCategory = "Adult",
            skillLevel = "Blue",
            weightCategory = "-82.3 kg",
            place = 2,
            resultNote = "Lost in the final",
            notes = "Good day.",
            fights = fights ?? []
        };

    private static object Minimal(DictionaryIds ids, string date = "2026-05-10", object[]? fights = null) =>
        new { name = "Local Cup", date, disciplineId = ids.Bjj, formatId = ids.Gi, fights = fights ?? [] };

    private static async Task ExpectValidationErrorAsync(HttpResponseMessage response, string key)
    {
        response.StatusCode.Should().Be(HttpStatusCode.BadRequest);
        (await response.Content.ReadFromJsonAsync<ValidationProblemDetails>())!.Errors.Keys.Should().Equal(key);
    }

    private static async Task<CompetitionDto> CreateAsync(LoggedInUser user, object body)
    {
        var response = await user.Client.PostAsJsonAsync("/api/competitions", body);
        response.StatusCode.Should().Be(HttpStatusCode.Created);
        return (await response.Content.ReadFromJsonAsync<CompetitionDto>(Json))!;
    }

    private static async Task<CompetitionDto> GetAsync(LoggedInUser user, int id) =>
        (await user.Client.GetFromJsonAsync<CompetitionDto>($"/api/competitions/{id}", Json))!;

    private static async Task<List<CompetitionSummaryDto>> ListAsync(LoggedInUser user, string query) =>
        (await user.Client.GetFromJsonAsync<List<CompetitionSummaryDto>>($"/api/competitions?{query}", Json))!;

    private async Task<List<int>> StoredOrdersAsync(int competitionId)
    {
        await using var db = fixture.CreateDbContext();
        return await db.Fights.IgnoreQueryFilters()
            .Where(f => f.CompetitionId == competitionId)
            .OrderBy(f => f.Order)
            .Select(f => f.Order)
            .ToListAsync();
    }

    private async Task<DictionaryIds> IdsAsync()
    {
        await using var db = fixture.CreateDbContext();
        var bjj = await db.Disciplines.SingleAsync(d => d.Code == "bjj");
        var gi = await db.DisciplineFormats.SingleAsync(f => f.DisciplineId == bjj.Id && f.Code == "gi");
        var noGi = await db.DisciplineFormats.SingleAsync(f => f.DisciplineId == bjj.Id && f.Code == "nogi");
        var freestyle = await db.DisciplineFormats.SingleAsync(f => f.Discipline.Code == "wrestling" && f.Code == "freestyle");
        var armbar = await db.Techniques.SingleAsync(t => t.Code == "armbar");
        var pinFall = await db.Techniques.SingleAsync(t => t.Code == "pin_fall");
        return new DictionaryIds(bjj.Id, gi.Id, noGi.Id, freestyle.Id, armbar.Id, pinFall.Id);
    }

    private record DictionaryIds(int Bjj, int Gi, int NoGi, int Freestyle, int Armbar, int PinFall);
}
