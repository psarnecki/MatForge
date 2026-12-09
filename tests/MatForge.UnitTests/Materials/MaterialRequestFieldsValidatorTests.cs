using FluentAssertions;
using MatForge.Application.Features.Materials;

namespace MatForge.UnitTests.Materials;

public class MaterialRequestFieldsValidatorTests
{
    [Theory]
    [InlineData("https://www.youtube.com/watch?v=abc")]
    public void Absolute_http_or_https_url_passes(string url)
    {
        Validate(url).Should().BeEmpty();
    }

    [Theory]
    [InlineData("youtube.com/watch?v=abc")]
    [InlineData("javascript:alert(1)")]
    public void Url_that_is_not_an_absolute_web_link_fails_on_url(string url)
    {
        Validate(url).Should().Equal("Url");
    }

    private static List<string> Validate(string url) =>
        new MaterialRequestFieldsValidator().Validate(new MaterialRequest { Title = "Armbar", Url = url })
            .Errors.Select(e => e.PropertyName).ToList();
}
