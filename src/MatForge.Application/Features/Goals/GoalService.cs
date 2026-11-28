using MatForge.Application.Common;
using MatForge.Data;
using MatForge.Data.Entities;
using MatForge.Data.Enums;
using Microsoft.EntityFrameworkCore;

namespace MatForge.Application.Features.Goals;

public class GoalService(AppDbContext db, ICurrentUser currentUser) : IGoalService
{
    private Guid UserId => currentUser.UserId ?? throw new InvalidOperationException("No user is logged in.");

    // For GET /api/goals (in progress by the nearest end date, then achieved and expired by the most recent end date, with no end date last, then id)
    public async Task<List<GoalDto>> GetAllAsync(GoalListQuery query, CancellationToken cancellationToken)
    {
        var goals = await db.Goals
            .AsNoTracking()
            .Include(g => g.Competition)
            .Where(g => query.IncludeArchived || !g.IsArchived)
            .ToListAsync(cancellationToken);

        var calculated = await CalculateAsync(goals, cancellationToken);

        // GoalState is declared in the list order
        return calculated
            .OrderBy(c => c.Progress.State)
            .ThenBy(c => EndOf(c.Goal) == null)
            .ThenBy(c => c.Progress.State == GoalState.InProgress ? EndOf(c.Goal)?.DayNumber : -EndOf(c.Goal)?.DayNumber)
            .ThenBy(c => c.Goal.Id)
            .Select(c => ToDto(c.Goal, c.Progress))
            .ToList();
    }

    // For GET /api/goals/{id}
    public async Task<GoalDto> GetAsync(int id, CancellationToken cancellationToken)
    {
        var goal = await db.Goals
            .AsNoTracking()
            .Include(g => g.Competition)
            .SingleOrDefaultAsync(g => g.Id == id, cancellationToken)
            ?? throw new NotFoundException("Goal not found.");

        var calculated = await CalculateAsync([goal], cancellationToken);
        return ToDto(goal, calculated[0].Progress);
    }

    // For POST /api/goals (rules checked by GoalRequestValidator)
    public async Task<GoalDto> CreateAsync(GoalRequest request, CancellationToken cancellationToken)
    {
        var goal = GoalMapper.ToEntity(request);
        goal.UserId = UserId;
        goal.CreatedAtUtc = DateTime.UtcNow;

        db.Goals.Add(goal);
        await db.SaveChangesAsync(cancellationToken);

        return await GetAsync(goal.Id, cancellationToken);
    }

    // For PUT /api/goals/{id} (replaces the goal, including the type and the archive flag, rules checked by GoalRequestValidator)
    public async Task<GoalDto> UpdateAsync(int id, GoalRequest request, CancellationToken cancellationToken)
    {
        var goal = await db.Goals.SingleOrDefaultAsync(g => g.Id == id, cancellationToken)
            ?? throw new NotFoundException("Goal not found.");

        goal.Type = request.Type!.Value;
        goal.Title = request.Title;
        goal.Description = request.Description;
        goal.StartDate = request.StartDate;
        goal.EndDate = request.EndDate;
        goal.TargetValue = request.TargetValue;
        goal.CompetitionId = request.CompetitionId;
        goal.ManualProgressPercent = request.ManualProgressPercent;
        goal.IsArchived = request.IsArchived;

        await db.SaveChangesAsync(cancellationToken);

        return await GetAsync(id, cancellationToken);
    }

    // For DELETE /api/goals/{id}
    public async Task DeleteAsync(int id, CancellationToken cancellationToken)
    {
        var goal = await db.Goals.SingleOrDefaultAsync(g => g.Id == id, cancellationToken)
            ?? throw new NotFoundException("Goal not found.");

        db.Goals.Remove(goal);
        await db.SaveChangesAsync(cancellationToken);
    }

    // Loads the sessions of all counted periods in one query
    private async Task<List<(Goal Goal, GoalProgress Progress)>> CalculateAsync(List<Goal> goals, CancellationToken cancellationToken)
    {
        var periods = goals
            .Where(g => g.Type != GoalType.Manual)
            .Select(g => (From: g.StartDate!.Value, To: EndOf(g)!.Value))
            .ToList();

        List<GoalSessionRow> sessions = [];
        if (periods.Count > 0)
        {
            var from = periods.Min(p => p.From);
            var to = periods.Max(p => p.To);
            sessions = await db.TrainingSessions
                .Where(s => s.Date >= from && s.Date <= to)
                .Select(s => new GoalSessionRow(s.Date, s.Rounds.Count))
                .ToListAsync(cancellationToken);
        }

        var today = DateOnly.FromDateTime(DateTime.Now);
        return goals.Select(g => (g, GoalCalculator.Calculate(g, sessions, today))).ToList();
    }

    // A prep goal ends on the date of its competition
    private static DateOnly? EndOf(Goal goal) =>
        goal.Type == GoalType.CompetitionPrep ? goal.Competition!.Date : goal.EndDate;

    private static GoalDto ToDto(Goal goal, GoalProgress progress) =>
        GoalMapper.ToDto(goal, progress.CurrentValue, progress.Progress, progress.State, progress.DaysRemaining);
}
