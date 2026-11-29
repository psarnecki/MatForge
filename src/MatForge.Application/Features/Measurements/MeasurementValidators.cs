using FluentValidation;

namespace MatForge.Application.Features.Measurements;

public class MeasurementRequestValidator : AbstractValidator<MeasurementRequest>
{
    public MeasurementRequestValidator()
    {
        RuleFor(r => r.Date)
            .Must(date => date <= DateOnly.FromDateTime(DateTime.Now))
            .WithMessage("Date can't be after today.")
            .When(r => r.Date != null);

        // The error sits on the first value field, where the form shows it
        RuleFor(r => r.WeightKg)
            .Must((request, _) => request.WeightKg != null || request.HeightCm != null || request.BodyFatPercent != null)
            .WithMessage("Enter at least one value: weight, height or body fat.");

        // No more decimals than the database column holds, so the saved value is the one entered
        RuleFor(r => r.WeightKg)
            .Must(value => HasAtMostDecimals(value, 2))
            .WithMessage("Use at most 2 decimals.");
        RuleFor(r => r.HeightCm)
            .Must(value => HasAtMostDecimals(value, 1))
            .WithMessage("Use at most 1 decimal.");
        RuleFor(r => r.BodyFatPercent)
            .Must(value => HasAtMostDecimals(value, 1))
            .WithMessage("Use at most 1 decimal.");
    }

    private static bool HasAtMostDecimals(decimal? value, int decimals) =>
        value == null || decimal.Round(value.Value, decimals) == value.Value;
}

public class MeasurementListQueryValidator : AbstractValidator<MeasurementListQuery>
{
    public MeasurementListQueryValidator()
    {
        // Both dates are optional, but when both are given they are in order
        RuleFor(q => q.To)
            .Must((query, to) => to >= query.From)
            .WithMessage("End date can't be before the start date.")
            .When(q => q.From != null && q.To != null);
    }
}
