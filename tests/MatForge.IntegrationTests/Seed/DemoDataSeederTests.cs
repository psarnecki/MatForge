using System.ComponentModel.DataAnnotations;
using System.Net.Http.Json;
using System.Text.Json.Nodes;
using FluentAssertions;
using MatForge.Application.Features.Competitions;
using MatForge.Application.Features.Sessions;
using MatForge.Data.Entities;
using MatForge.Data.Seed;
using Microsoft.AspNetCore.Hosting;
using Microsoft.EntityFrameworkCore;

namespace MatForge.IntegrationTests.Seed;

[Collection("Database")]
public class DemoDataSeederTests(DatabaseFixture fixture)
{
    private static readonly DateOnly Today = DateOnly.FromDateTime(DateTime.Now);

    [Fact]
    public async Task Start_with_demo_data_creates_the_demo_user_who_can_log_in()
    {
        await using (var db = fixture.CreateDbContext())
        {
            await db.Users.Where(u => u.Email == DemoDataSeeder.Email).ExecuteDeleteAsync();
        }

        await StartWithDemoDataAsync();

        var client = fixture.ApiFactory.CreateClient();
        (await client.PostAsJsonAsync("/api/auth/login?useCookies=true",
            new { email = DemoDataSeeder.Email, password = "Demo1234!" })).EnsureSuccessStatusCode();
        var profile = (await client.GetFromJsonAsync<JsonObject>("/api/me"))!;
        profile["firstName"]!.GetValue<string>().Should().Be("Alex");
        profile["clubs"]!.AsArray().Should().HaveCount(3);
        profile["belts"]!.AsArray().Should().ContainSingle();
        var rows = await CountDemoRowsAsync();
        rows["Sessions"].Should().BeGreaterThan(1000);
        rows["Rounds"].Should().BeGreaterThan(3000);
        rows["Competitions"].Should().BeGreaterThan(20);
        rows["Goals"].Should().Be(2);
        rows["Materials"].Should().Be(8);
        rows["Measurements"].Should().Be(13);
    }

    [Fact]
    public async Task Second_start_creates_nothing()
    {
        await StartWithDemoDataAsync();
        var before = await CountDemoRowsAsync();

        await StartWithDemoDataAsync();

        before["Users"].Should().Be(1);
        (await CountDemoRowsAsync()).Should().Equal(before);
    }

    [Fact]
    public async Task Every_demo_session_and_competition_passes_the_api_validators()
    {
        var userId = await EnsureDemoUserAsync();
        await using var db = fixture.CreateDbContext(userId);
        var sessions = await db.TrainingSessions.AsNoTracking()
            .Include(s => s.Rounds.OrderBy(r => r.Order))
            .OrderBy(s => s.Date).ThenBy(s => s.Id)
            .ToListAsync();
        var competitions = await db.Competitions.AsNoTracking()
            .Include(c => c.Fights.OrderBy(f => f.Order))
            .OrderBy(c => c.Date).ThenBy(c => c.Id)
            .ToListAsync();
        var sessionValidator = new SessionRequestValidator(db);
        var competitionValidator = new CompetitionRequestValidator(db);

        var errors = new List<string>();
        foreach (var session in sessions)
        {
            var request = ToRequest(session);
            errors.AddRange(DataAnnotationErrors(request).Concat(request.Rounds.SelectMany(DataAnnotationErrors))
                .Select(error => $"{session.Date}: {error}"));
            var result = await sessionValidator.ValidateAsync(request);
            errors.AddRange(result.Errors.Select(error => $"{session.Date} {error.PropertyName}: {error.ErrorMessage}"));
        }

        foreach (var competition in competitions)
        {
            var request = ToRequest(competition);
            errors.AddRange(DataAnnotationErrors(request).Concat(request.Fights.SelectMany(DataAnnotationErrors))
                .Select(error => $"{competition.Date}: {error}"));
            var result = await competitionValidator.ValidateAsync(request);
            errors.AddRange(result.Errors.Select(error => $"{competition.Date} {error.PropertyName}: {error.ErrorMessage}"));
        }

        sessions.Should().NotBeEmpty();
        competitions.Should().NotBeEmpty();
        errors.Should().BeEmpty();
    }

    // Starts the API with Seed:DemoData=true (migrations, dictionaries, then demo data)
    private async Task StartWithDemoDataAsync()
    {
        await using var factory = fixture.ApiFactory.WithWebHostBuilder(builder => builder.UseSetting("Seed:DemoData", "true"));
        _ = factory.Server;
    }

    private async Task<JsonNode> GetDemoInsightsAsync(DateOnly from, DateOnly to)
    {
        var client = fixture.ApiFactory.CreateClient();
        (await client.PostAsJsonAsync("/api/auth/login?useCookies=true",
            new { email = DemoDataSeeder.Email, password = "Demo1234!" })).EnsureSuccessStatusCode();
        return JsonNode.Parse(await client.GetStringAsync($"/api/analytics/insights?from={from:yyyy-MM-dd}&to={to:yyyy-MM-dd}"))!;
    }

    // Each insight's type, rule and parameter name (empty for trends)
    private static List<string> Items(JsonNode items) =>
        items.AsArray()
            .Select(i => $"{i!["type"]!.GetValue<string>()} {i["rule"]!.GetValue<string>()} {i["params"]!["name"]?.GetValue<string>()}")
            .ToList();

    private async Task<Guid> EnsureDemoUserAsync()
    {
        await using var db = fixture.CreateDbContext();
        if (!await db.Users.AnyAsync(u => u.Email == DemoDataSeeder.Email))
        {
            await StartWithDemoDataAsync();
        }

        return await db.Users.Where(u => u.Email == DemoDataSeeder.Email).Select(u => u.Id).SingleAsync();
    }

    private async Task<Dictionary<string, int>> CountDemoRowsAsync()
    {
        await using var db = fixture.CreateDbContext();
        var userIds = db.Users.Where(u => u.Email == DemoDataSeeder.Email).Select(u => u.Id);
        return new Dictionary<string, int>
        {
            ["Users"] = await userIds.CountAsync(),
            ["Clubs"] = await db.Clubs.IgnoreQueryFilters().CountAsync(e => userIds.Contains(e.UserId)),
            ["UserBelts"] = await db.UserBelts.IgnoreQueryFilters().CountAsync(e => userIds.Contains(e.UserId)),
            ["Sessions"] = await db.TrainingSessions.IgnoreQueryFilters().CountAsync(e => userIds.Contains(e.UserId)),
            ["Rounds"] = await db.SparringRounds.IgnoreQueryFilters().CountAsync(e => userIds.Contains(e.TrainingSession.UserId)),
            ["Competitions"] = await db.Competitions.IgnoreQueryFilters().CountAsync(e => userIds.Contains(e.UserId)),
            ["Fights"] = await db.Fights.IgnoreQueryFilters().CountAsync(e => userIds.Contains(e.Competition.UserId)),
            ["Goals"] = await db.Goals.IgnoreQueryFilters().CountAsync(e => userIds.Contains(e.UserId)),
            ["Materials"] = await db.Materials.IgnoreQueryFilters().CountAsync(e => userIds.Contains(e.UserId)),
            ["Measurements"] = await db.BodyMeasurements.IgnoreQueryFilters().CountAsync(e => userIds.Contains(e.UserId))
        };
    }

    // Each session as its day counted from the Monday of the end week, followed by all of its fields
    private static List<(int Day, string Session)> Layout(DemoDictionary dictionary, DateOnly endDate)
    {
        var data = DemoDataGenerator.Generate(endDate, dictionary);
        var monday = endDate.AddDays(-(((int)endDate.DayOfWeek + 6) % 7));

        data.Sessions.Should().NotBeEmpty()
            .And.OnlyContain(s => s.Date <= endDate && s.Date >= monday.AddDays(-7 * (DemoDataGenerator.Weeks - 1)));

        return data.Sessions
            .Select(s => (s.Date.DayNumber - monday.DayNumber,
                $"{s.Kind} {s.DisciplineId} {s.FormatId} {s.CharacterId} {s.Club?.Name} {s.ActivityTypeId} " +
                $"{s.DurationMinutes} {s.Feeling} {s.Notes} " +
                string.Join(",", s.Rounds.Select(r => $"{r.Result}/{r.TechniqueId}/{r.PositionId}"))))
            .ToList();
    }

    // Each competition as its day counted from the Monday of the end week, followed by its fields and fights
    private static List<string> CompetitionLayout(DemoDictionary dictionary, DateOnly endDate)
    {
        var monday = endDate.AddDays(-(((int)endDate.DayOfWeek + 6) % 7));
        return DemoDataGenerator.Generate(endDate, dictionary).Competitions
            .Select(c => $"{c.Date.DayNumber - monday.DayNumber} {c.Name} {c.DisciplineId} {c.FormatId} {c.Place} {c.ResultNote} " +
                string.Join(",", c.Fights.Select(f => $"{f.Result}/{f.Method}/{f.TechniqueId}/{f.DurationSeconds}/{f.OpponentName}")))
            .ToList();
    }

    private static CompetitionRequest ToRequest(Competition competition) => new()
    {
        Name = competition.Name,
        Date = competition.Date,
        Location = competition.Location,
        DisciplineId = competition.DisciplineId,
        FormatId = competition.FormatId,
        AgeCategory = competition.AgeCategory,
        SkillLevel = competition.SkillLevel,
        WeightCategory = competition.WeightCategory,
        Place = competition.Place,
        ResultNote = competition.ResultNote,
        Notes = competition.Notes,
        Fights = competition.Fights
            .Select(f => new FightRequest
            {
                OpponentName = f.OpponentName, Result = f.Result, Method = f.Method, TechniqueId = f.TechniqueId,
                DurationSeconds = f.DurationSeconds, Notes = f.Notes
            })
            .ToList()
    };

    private static SessionRequest ToRequest(TrainingSession session) => new()
    {
        Kind = session.Kind,
        Date = session.Date,
        DurationMinutes = session.DurationMinutes,
        Feeling = session.Feeling,
        Notes = session.Notes,
        DisciplineId = session.DisciplineId,
        FormatId = session.FormatId,
        CharacterId = session.CharacterId,
        ClubId = session.ClubId,
        ActivityTypeId = session.ActivityTypeId,
        Rounds = session.Rounds
            .Select(r => new RoundRequest { Result = r.Result, TechniqueId = r.TechniqueId, PositionId = r.PositionId, Notes = r.Notes })
            .ToList()
    };

    // The same DataAnnotations checks the API runs before the validators
    private static IEnumerable<string> DataAnnotationErrors(object model)
    {
        var results = new List<ValidationResult>();
        Validator.TryValidateObject(model, new ValidationContext(model), results, validateAllProperties: true);
        return results.Select(r => r.ErrorMessage!);
    }
}
