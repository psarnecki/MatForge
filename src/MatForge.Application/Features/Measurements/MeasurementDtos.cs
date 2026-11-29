using System.ComponentModel.DataAnnotations;

namespace MatForge.Application.Features.Measurements;

public record MeasurementDto(int Id, DateOnly Date, decimal? WeightKg, decimal? HeightCm, decimal? BodyFatPercent);

// Date is nullable so that a missing value fails [Required] instead of becoming the C# default
public class MeasurementRequest
{
    [Required]
    public DateOnly? Date { get; init; }

    [Range(20.0, 300.0)]
    public decimal? WeightKg { get; init; }

    [Range(100.0, 250.0)]
    public decimal? HeightCm { get; init; }

    [Range(2.0, 60.0)]
    public decimal? BodyFatPercent { get; init; }
}

public class MeasurementListQuery
{
    public DateOnly? From { get; init; }
    public DateOnly? To { get; init; }
}
