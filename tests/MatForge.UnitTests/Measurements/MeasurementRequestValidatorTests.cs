using System.Globalization;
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
    public void Weight_alone_passes()
    {
        Validate(Measurement(weight: 81.4m)).Should().BeEmpty();
    }

    [Fact]
    public void Height_alone_passes()
    {
        Validate(Measurement(height: 181m)).Should().BeEmpty();
    }

    [Fact]
    public void Body_fat_alone_passes()
    {
        Validate(Measurement(bodyFat: 18.5m)).Should().BeEmpty();
    }

    [Fact]
    public void No_value_fails_on_weight_kg()
    {
        Validate(Measurement()).Should().Equal("WeightKg");
    }

    [Fact]
    public void Today_passes()
    {
        Validate(Measurement(weight: 81.4m, date: Today)).Should().BeEmpty();
    }

    [Fact]
    public void Tomorrow_fails_on_date()
    {
        Validate(Measurement(weight: 81.4m, date: Today.AddDays(1))).Should().Equal("Date");
    }

    [Theory]
    [InlineData("81.25")]
    [InlineData("81.250")]
    [InlineData("81")]
    public void Weight_with_at_most_2_decimals_passes(string weight)
    {
        Validate(Measurement(weight: decimal.Parse(weight, CultureInfo.InvariantCulture))).Should().BeEmpty();
    }

    [Fact]
    public void Weight_with_3_decimals_fails_on_weight_kg()
    {
        Validate(Measurement(weight: 81.255m)).Should().Equal("WeightKg");
    }

    [Fact]
    public void Height_with_1_decimal_passes()
    {
        Validate(Measurement(height: 180.5m)).Should().BeEmpty();
    }

    [Fact]
    public void Height_with_2_decimals_fails_on_height_cm()
    {
        Validate(Measurement(height: 180.55m)).Should().Equal("HeightCm");
    }

    [Fact]
    public void Body_fat_with_1_decimal_passes()
    {
        Validate(Measurement(bodyFat: 18.5m)).Should().BeEmpty();
    }

    [Fact]
    public void Body_fat_with_2_decimals_fails_on_body_fat_percent()
    {
        Validate(Measurement(bodyFat: 18.55m)).Should().Equal("BodyFatPercent");
    }

    private static MeasurementRequest Measurement(decimal? weight = null, decimal? height = null, decimal? bodyFat = null,
        DateOnly? date = null) =>
        new() { Date = date ?? Today.AddDays(-1), WeightKg = weight, HeightCm = height, BodyFatPercent = bodyFat };

    private static List<string> Validate(MeasurementRequest request) =>
        new MeasurementRequestValidator().Validate(request).Errors.Select(e => e.PropertyName).ToList();
}
