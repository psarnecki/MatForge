using FluentAssertions;
using MatForge.Application.Features.Sessions;

namespace MatForge.UnitTests.Sessions;

public class SessionListQueryValidatorTests
{
    private static readonly DateOnly From = new(2026, 1, 1);

    [Fact]
    public void Range_of_401_days_fails_on_to()
    {
        Validate(From, From.AddDays(401)).Should().Equal("To");
    }

    private static List<string> Validate(DateOnly? from, DateOnly? to) =>
        new SessionListQueryValidator().Validate(new SessionListQuery { From = from, To = to })
            .Errors.Select(e => e.PropertyName).ToList();
}
