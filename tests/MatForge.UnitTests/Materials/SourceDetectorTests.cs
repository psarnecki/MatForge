using FluentAssertions;
using MatForge.Application.Features.Materials;
using MatForge.Data.Enums;

namespace MatForge.UnitTests.Materials;

public class SourceDetectorTests
{
    [Theory]
    [InlineData("https://youtube.com/watch?v=abc", MaterialSource.YouTube)]
    [InlineData("https://vm.tiktok.com/abc/", MaterialSource.TikTok)]
    [InlineData("https://fb.watch/abc/", MaterialSource.Facebook)]
    public void Known_domain_and_its_subdomains_give_their_source(string url, MaterialSource expected)
    {
        SourceDetector.Detect(url).Should().Be(expected);
    }

    [Theory]
    [InlineData("HTTPS://WWW.YOUTUBE.COM/watch?v=abc", MaterialSource.YouTube)]
    [InlineData("https://www.youtube.com:443/watch?v=abc", MaterialSource.YouTube)]
    public void Host_case_and_port_do_not_matter(string url, MaterialSource expected)
    {
        SourceDetector.Detect(url).Should().Be(expected);
    }

    [Theory]
    [InlineData("https://notyoutube.com/watch?v=abc")]
    [InlineData("https://youtube.com.example.org/watch?v=abc")]
    public void Look_alike_or_other_host_gives_other(string url)
    {
        SourceDetector.Detect(url).Should().Be(MaterialSource.Other);
    }
}
