using System.Globalization;
using MatForge.Data.Entities;
using MatForge.Data.Enums;

namespace MatForge.Data.Seed;

public record DemoData(List<Club> Clubs, List<UserBelt> Belts, List<TrainingSession> Sessions, List<Competition> Competitions,
    List<Goal> Goals);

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

        return new DemoData(clubs, [belt], sessions, competitions, goals);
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
