using FluentAssertions;
using MatForge.Application.Features.Materials;
using MatForge.Data.Enums;

namespace MatForge.UnitTests.Materials;

public class SourceDetectorTests
{
    [Theory]
    [InlineData("https://youtube.com/watch?v=abc", MaterialSource.YouTube)]
    [InlineData("https://www.youtube.com/watch?v=abc", MaterialSource.YouTube)]
    [InlineData("https://m.youtube.com/watch?v=abc", MaterialSource.YouTube)]
    [InlineData("https://youtu.be/abc", MaterialSource.YouTube)]
    [InlineData("https://www.instagram.com/p/abc/", MaterialSource.Instagram)]
    [InlineData("https://www.tiktok.com/@coach/video/123", MaterialSource.TikTok)]
    [InlineData("https://vm.tiktok.com/abc/", MaterialSource.TikTok)]
    [InlineData("https://www.facebook.com/watch/?v=123", MaterialSource.Facebook)]
    [InlineData("https://m.facebook.com/story.php?id=1", MaterialSource.Facebook)]
    [InlineData("https://fb.com/abc", MaterialSource.Facebook)]
    [InlineData("https://fb.watch/abc/", MaterialSource.Facebook)]
    [InlineData("http://youtube.com/watch?v=abc", MaterialSource.YouTube)]
    public void Known_domain_and_its_subdomains_give_their_source(string url, MaterialSource expected)
    {
        SourceDetector.Detect(url).Should().Be(expected);
    }

    [Theory]
    [InlineData("HTTPS://WWW.YOUTUBE.COM/watch?v=abc", MaterialSource.YouTube)]
    [InlineData("https://Vm.TikTok.com/abc/", MaterialSource.TikTok)]
    [InlineData("https://www.youtube.com:443/watch?v=abc", MaterialSource.YouTube)]
    [InlineData("http://fb.watch:8080/abc", MaterialSource.Facebook)]
    public void Host_case_and_port_do_not_matter(string url, MaterialSource expected)
    {
        SourceDetector.Detect(url).Should().Be(expected);
    }

    [Theory]
    [InlineData("https://notyoutube.com/watch?v=abc")]
    [InlineData("https://youtube.com.example.org/watch?v=abc")]
    [InlineData("https://youtube.com@example.org/watch?v=abc")]
    [InlineData("https://example.org/youtube.com")]
    [InlineData("https://myfb.watch/abc")]
    [InlineData("https://www.bjj-blog.example/armbar")]
    public void Look_alike_or_other_host_gives_other(string url)
    {
        SourceDetector.Detect(url).Should().Be(MaterialSource.Other);
    }

    [Theory]
    [InlineData("youtube.com/watch?v=abc")]
    [InlineData("not a link")]
    [InlineData("")]
    public void Text_that_is_not_an_absolute_url_gives_other(string url)
    {
        SourceDetector.Detect(url).Should().Be(MaterialSource.Other);
    }
}
