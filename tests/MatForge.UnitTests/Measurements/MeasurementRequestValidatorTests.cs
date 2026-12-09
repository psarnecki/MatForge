using FluentAssertions;
using MatForge.Application.Features.Measurements;

namespace MatForge.UnitTests.Measurements;

public class MeasurementRequestValidatorTests
{
    private static readonly DateOnly Today = DateOnly.FromDateTime(DateTime.Now);

    [Fact]
    public void All_three_values_pass()
    {
        Validate(Measurement(weight: 81.4m, height: 181m, bodyFat: 18.5m)).Should().BeEmpty();
    }

    [Fact]
    public void No_value_fails_on_weight_kg()
    {
        Validate(Measurement()).Should().Equal("WeightKg");
    }

    [Fact]
    public void Weight_with_3_decimals_fails_on_weight_kg()
    {
        Validate(Measurement(weight: 81.255m)).Should().Equal("WeightKg");
    }

    private static MeasurementRequest Measurement(decimal? weight = null, decimal? height = null, decimal? bodyFat = null,
        DateOnly? date = null) =>
        new() { Date = date ?? Today.AddDays(-1), WeightKg = weight, HeightCm = height, BodyFatPercent = bodyFat };

    private static List<string> Validate(MeasurementRequest request) =>
        new MeasurementRequestValidator().Validate(request).Errors.Select(e => e.PropertyName).ToList();
}
