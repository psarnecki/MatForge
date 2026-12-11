using FluentAssertions;
using MatForge.Application.Features.Analytics;

namespace MatForge.UnitTests.Analytics;

public class AnalyticsQueryValidatorTests
{
    private static readonly DateOnly Today = DateOnly.FromDateTime(DateTime.Now);
    private static readonly DateOnly LastAllowedTo = new(Today.Year + 1, 12, 31);

    [Theory]
    [InlineData(false, false)]
    [InlineData(true, false)]
    public void Missing_dates_pass(bool hasFrom, bool hasTo)
    {
        var date = new DateOnly(2026, 1, 1);

        Validate(hasFrom ? date : null, hasTo ? date : null).Should().BeEmpty();
    }

    [Fact]
    public void To_on_31_december_next_year_passes()
    {
        Validate(null, LastAllowedTo).Should().BeEmpty();
    }

    private static List<string> Validate(DateOnly? from, DateOnly? to) =>
        new AnalyticsQueryValidator().Validate(new AnalyticsQuery { From = from, To = to })
            .Errors.Select(e => e.PropertyName).ToList();
}
