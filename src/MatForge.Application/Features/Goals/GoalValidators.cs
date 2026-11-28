using FluentValidation;
using MatForge.Data;
using MatForge.Data.Enums;
using Microsoft.EntityFrameworkCore;

namespace MatForge.Application.Features.Goals;

// Rules that need only the request
public class GoalRequestFieldsValidator : AbstractValidator<GoalRequest>
{
    public GoalRequestFieldsValidator()
    {
        // Count goals need a period and a target
        When(r => r.Type is GoalType.TrainingCount or GoalType.SparringRoundCount, () =>
        {
            RuleFor(r => r.StartDate).NotNull().WithMessage("Choose a start date.");
            RuleFor(r => r.EndDate).NotNull().WithMessage("Choose an end date.");
            RuleFor(r => r.TargetValue).NotNull().WithMessage("Enter a target.");
        });

        // A prep goal ends on the competition date, so it has no end date of its own
        When(r => r.Type == GoalType.CompetitionPrep, () =>
        {
            RuleFor(r => r.StartDate).NotNull().WithMessage("Choose a start date.");
            RuleFor(r => r.CompetitionId).NotNull().WithMessage("Choose a competition.");
            RuleFor(r => r.EndDate).Null().WithMessage("A competition goal ends on the competition date.");
        });

        // A manual goal has its progress set by hand, its dates are optional
        When(r => r.Type == GoalType.Manual, () =>
        {
            RuleFor(r => r.ManualProgressPercent).NotNull().WithMessage("Set the progress.");
            RuleFor(r => r.TargetValue).Null().WithMessage("A manual goal has no target.");
        });

        RuleFor(r => r.CompetitionId)
            .Null().WithMessage("Only a competition goal has a competition.")
            .When(r => r.Type is not (null or GoalType.CompetitionPrep));

        RuleFor(r => r.ManualProgressPercent)
            .Null().WithMessage("Only a manual goal has its progress set by hand.")
            .When(r => r.Type is not (null or GoalType.Manual));

        // A prep goal already fails on any end date
        RuleFor(r => r.EndDate)
            .Must((request, end) => end >= request.StartDate)
            .WithMessage("Choose an end date that is not before the start date.")
            .When(r => r.Type != GoalType.CompetitionPrep && r.StartDate != null && r.EndDate != null);
    }
}

public class GoalRequestValidator : AbstractValidator<GoalRequest>
{
    public GoalRequestValidator(AppDbContext db)
    {
        Include(new GoalRequestFieldsValidator());

        // The competition belongs to the current user (the query filter hides other users' competitions) and the goal starts by its date
        RuleFor(r => r.CompetitionId).CustomAsync(async (competitionId, context, cancellationToken) =>
        {
            if (competitionId == null)
            {
                return;
            }

            var competitionDate = await db.Competitions
                .Where(c => c.Id == competitionId)
                .Select(c => (DateOnly?)c.Date)
                .SingleOrDefaultAsync(cancellationToken);
            if (competitionDate == null)
            {
                context.AddFailure("Choose one of your competitions.");
            }
            else if (context.InstanceToValidate.StartDate > competitionDate)
            {
                context.AddFailure(nameof(GoalRequest.StartDate), "Choose a start date on or before the competition date.");
            }
        }).When(r => r.Type == GoalType.CompetitionPrep);
    }
}
