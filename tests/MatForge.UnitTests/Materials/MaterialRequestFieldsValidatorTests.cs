using FluentAssertions;
using MatForge.Application.Features.Materials;

namespace MatForge.UnitTests.Materials;

public class MaterialRequestFieldsValidatorTests
{
    [Theory]
    [InlineData("https://www.youtube.com/watch?v=abc")]
    [InlineData("http://example.org/armbar")]
    [InlineData("HTTPS://WWW.YOUTUBE.COM/watch?v=abc")]
    [InlineData("https://example.org:8443/armbar")]
    [InlineData("https://example.org/armbar?part=2#details")]
    [InlineData("https://example.org")]
    public void Absolute_http_or_https_url_passes(string url)
    {
        Validate(url).Should().BeEmpty();
    }

    [Theory]
    [InlineData("youtube.com/watch?v=abc")]
    [InlineData("www.youtube.com")]
    [InlineData("javascript:alert(1)")]
    [InlineData("ftp://example.org/armbar.mp4")]
    [InlineData("mailto:coach@example.org")]
    [InlineData("file:///C:/videos/armbar.mp4")]
    [InlineData("data:text/html,<p>armbar</p>")]
    [InlineData("//www.youtube.com/watch?v=abc")]
    [InlineData("/watch?v=abc")]
    [InlineData("https://")]
    [InlineData("https:example.org")]
    [InlineData("https://you tube.com/watch")]
    [InlineData("not a link")]
    [InlineData("")]
    public void Url_that_is_not_an_absolute_web_link_fails_on_url(string url)
    {
        Validate(url).Should().Equal("Url");
    }

    // Uri escapes spaces in the path and trims spaces at both ends
    [Theory]
    [InlineData("https://example.org/arm bar")]
    [InlineData("  https://example.org/armbar  ")]
    public void Url_that_uri_can_repair_passes(string url)
    {
        Validate(url).Should().BeEmpty();
    }

    private static List<string> Validate(string url) =>
        new MaterialRequestFieldsValidator().Validate(new MaterialRequest { Title = "Armbar", Url = url })
            .Errors.Select(e => e.PropertyName).ToList();
}
