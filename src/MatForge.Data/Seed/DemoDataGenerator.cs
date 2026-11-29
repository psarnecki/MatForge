using System.Globalization;
using MatForge.Data.Entities;
using MatForge.Data.Enums;

namespace MatForge.Data.Seed;

public record DemoData(List<Club> Clubs, List<UserBelt> Belts, List<TrainingSession> Sessions, List<Competition> Competitions,
    List<Goal> Goals, List<Material> Materials, List<BodyMeasurement> Measurements);

// Five years of a competitive grappler's training, aligned to the week of the end date
public static class DemoDataGenerator
{
    // Weeks of history, the last one being the week of the end date
    public const int Weeks = 260;

    public static DemoData Generate(DateOnly endDate, DemoDictionary dictionary)
    {
        var random = new Random(42);
        var clubs = new[] { DemoWeekPlan.NorthSide, DemoWeekPlan.Riverside, DemoWeekPlan.CityWrestling }
            .Select(name => new Club { Name = name })
            .ToList();
        var rounds = new DemoRounds(random, dictionary);
        var weekPlan = new DemoWeekPlan(random, dictionary, clubs.ToDictionary(c => c.Name), rounds);
        var competitionPlan = new DemoCompetitions(random, dictionary, rounds);

        var endWeekMonday = endDate.AddDays(-(((int)endDate.DayOfWeek + 6) % 7));
        var sessions = new List<TrainingSession>();
        var competitions = new List<Competition>();
        for (var weeksBack = Weeks - 1; weeksBack >= 0; weeksBack--)
        {
            var monday = endWeekMonday.AddDays(-7 * weeksBack);
            var competition = competitionPlan.ForWeek(weeksBack, monday.AddDays(5));
            if (competition != null)
            {
                competitions.Add(competition);
            }

            sessions.AddRange(weekPlan.Sessions(weeksBack, monday, competition != null));
        }

        // The next competition is already planned, a few weeks after the end date
        var upcomingSaturday = endWeekMonday.AddDays(7 * DemoCompetitions.UpcomingWeeks + 5);
        var upcoming = competitionPlan.ForWeek(-DemoCompetitions.UpcomingWeeks, upcomingSaturday)!;
        competitions.Add(upcoming);

        // The whole last week is drawn first, so dropping the days after the end date moves nothing before it
        sessions.RemoveAll(s => s.Date > endDate);

        var belt = new UserBelt
        {
            DisciplineId = dictionary.Disciplines["bjj"], BeltId = dictionary.Belts[("bjj", "brown")], Degree = 0
        };

        // Goals use no random numbers, so the history above stays the same
        // The round goal covers five whole weeks with the end week in the middle, so its progress does not depend on the day of the month
        var roundsStart = endWeekMonday.AddDays(-21);
        var roundsEnd = endWeekMonday.AddDays(13);
        List<Goal> goals =
        [
            new()
            {
                Type = GoalType.CompetitionPrep, Title = $"Prepare for {upcoming.Name}", Competition = upcoming,
                StartDate = upcoming.Date.AddDays(-56), TargetValue = 50
            },
            new()
            {
                Type = GoalType.SparringRoundCount, Title = RoundGoalTitle(RoundTarget, roundsStart, roundsEnd),
                StartDate = roundsStart, EndDate = roundsEnd, TargetValue = RoundTarget
            }
        ];

        return new DemoData(clubs, [belt], sessions, competitions, goals, Materials(dictionary), Measurements(endWeekMonday));
    }

    // Weight (with a bump in the injury weeks), height and body fat
    private static readonly (decimal WeightKg, decimal? HeightCm, decimal? BodyFatPercent)[] MeasurementValues =
    [
        (84.6m, 181.0m, 19.2m), (84.1m, null, null), (83.7m, null, null),
        (83.2m, null, 18.4m), (82.9m, null, null), (82.6m, null, null),
        (83.4m, null, 19.6m), (84.0m, null, null), (83.5m, null, null),
        (82.8m, null, 18.1m), (82.1m, null, null), (81.7m, null, null),
        (81.2m, 181.5m, 17.3m)
    ];

    // One entry every 4 weeks, the last one on the Monday of the end week
    private static List<BodyMeasurement> Measurements(DateOnly endWeekMonday) =>
        MeasurementValues
            .Select((values, index) => new BodyMeasurement
            {
                Date = endWeekMonday.AddDays(-28 * (MeasurementValues.Length - 1 - index)),
                WeightKg = values.WeightKg, HeightCm = values.HeightCm, BodyFatPercent = values.BodyFatPercent
            })
            .ToList();

    // Sample links on each source's real host, hardcoded because source detection lives in the Application layer
    private static List<Material> Materials(DemoDictionary dictionary)
    {
        Material Sample(string title, string url, MaterialSource source, string? category, MaterialStatus status, string? notes = null) =>
            new()
            {
                Title = title, Url = url, Source = source, Status = status, Notes = notes,
                CategoryId = category == null ? null : dictionary.MaterialCategories[category]
            };

        return
        [
            Sample("Rear naked choke finishing details", "https://www.youtube.com/watch?v=demoRncGrip",
                MaterialSource.YouTube, "submissions", MaterialStatus.Mastered, "Hide the choking hand behind the head."),
            Sample("Armbar chain from closed guard", "https://youtu.be/demoGuardArm",
                MaterialSource.YouTube, "guard", MaterialStatus.Practiced),
            Sample("Knee cut pass against half guard", "https://www.instagram.com/p/demo-knee-cut/",
                MaterialSource.Instagram, "guard_passing", MaterialStatus.Watched),
            Sample("Single leg finishes after the shot", "https://www.tiktok.com/@demo.grappler/video/1000000001",
                MaterialSource.TikTok, "takedowns", MaterialStatus.Saved),
            Sample("Taking the back after a sprawl", "https://vm.tiktok.com/demo-sprawl/",
                MaterialSource.TikTok, "transitions_scrambles", MaterialStatus.Watched),
            Sample("Mount escape fundamentals", "https://www.facebook.com/watch/?v=1000000002",
                MaterialSource.Facebook, "escapes", MaterialStatus.Practiced),
            Sample("Heel hook defense in the saddle", "https://fb.watch/demo-saddle/",
                MaterialSource.Facebook, "defense", MaterialStatus.Saved, "Clear the knee line before turning."),
            Sample("Leg lock safety for beginners", "https://example.org/demo/leg-lock-safety",
                MaterialSource.Other, null, MaterialStatus.Saved)
        ];
    }

    private const int RoundTarget = 100;

    // "100 sparring rounds in November" or "100 sparring rounds, Nov-Dec"
    public static string RoundGoalTitle(int target, DateOnly start, DateOnly end)
    {
        var culture = CultureInfo.InvariantCulture;
        return start.Month == end.Month
            ? $"{target} sparring rounds in {start.ToString("MMMM", culture)}"
            : $"{target} sparring rounds, {start.ToString("MMM", culture)}-{end.ToString("MMM", culture)}";
    }
}
