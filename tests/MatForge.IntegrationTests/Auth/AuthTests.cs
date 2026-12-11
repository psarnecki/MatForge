using System.Net;
using System.Net.Http.Json;
using FluentAssertions;
using Microsoft.AspNetCore.Mvc.Testing;

namespace MatForge.IntegrationTests.Auth;

[Collection("Database")]
public class AuthTests(DatabaseFixture fixture)
{
    [Fact]
    public async Task Register_login_profile_logout_flow_works()
    {
        var client = fixture.ApiFactory.CreateClient();
        var credentials = new { email = $"flow-{Guid.NewGuid():N}@test.local", password = "Test1234!" };

        (await client.PostAsJsonAsync("/api/auth/register", credentials)).StatusCode.Should().Be(HttpStatusCode.OK);
        (await client.PostAsJsonAsync("/api/auth/login?useCookies=true", credentials)).StatusCode.Should().Be(HttpStatusCode.OK);

        var me = await client.GetAsync("/api/me");
        me.StatusCode.Should().Be(HttpStatusCode.OK);
        (await me.Content.ReadAsStringAsync()).Should().Contain(credentials.email);

        (await client.PostAsync("/api/auth/logout", null)).StatusCode.Should().Be(HttpStatusCode.NoContent);
        (await client.GetAsync("/api/me")).StatusCode.Should().Be(HttpStatusCode.Unauthorized);
    }

    [Fact]
    public async Task Unauthenticated_request_returns_401()
    {
        var client = fixture.ApiFactory.CreateClient();

        var response = await client.GetAsync("/api/me");

        response.StatusCode.Should().Be(HttpStatusCode.Unauthorized);
    }

    [Fact]
    public async Task Login_with_wrong_password_returns_401()
    {
        var client = fixture.ApiFactory.CreateClient();
        var email = $"wrong-{Guid.NewGuid():N}@test.local";
        await client.PostAsJsonAsync("/api/auth/register", new { email, password = "Test1234!" });

        var response = await client.PostAsJsonAsync("/api/auth/login?useCookies=true", new { email, password = "Wrong1234!" });

        response.StatusCode.Should().Be(HttpStatusCode.Unauthorized);
        (await client.GetAsync("/api/me")).StatusCode.Should().Be(HttpStatusCode.Unauthorized);
    }

    [Fact]
    public async Task Cookies_from_before_logout_no_longer_work()
    {
        var client = fixture.ApiFactory.CreateClient(new WebApplicationFactoryClientOptions { HandleCookies = false });
        var credentials = new { email = $"logout-{Guid.NewGuid():N}@test.local", password = "Test1234!" };
        await client.PostAsJsonAsync("/api/auth/register", credentials);
        var cookie = await LoginCookieAsync(client, credentials);
        var otherDeviceCookie = await LoginCookieAsync(client, credentials);
        (await SendWithCookieAsync(client, HttpMethod.Get, "/api/me", otherDeviceCookie)).StatusCode.Should().Be(HttpStatusCode.OK);

        (await SendWithCookieAsync(client, HttpMethod.Post, "/api/auth/logout", cookie)).StatusCode.Should().Be(HttpStatusCode.NoContent);

        (await SendWithCookieAsync(client, HttpMethod.Get, "/api/me", cookie)).StatusCode.Should().Be(HttpStatusCode.Unauthorized);
        (await SendWithCookieAsync(client, HttpMethod.Get, "/api/me", otherDeviceCookie)).StatusCode.Should().Be(HttpStatusCode.Unauthorized);
    }

    private static async Task<string> LoginCookieAsync(HttpClient client, object credentials)
    {
        var response = await client.PostAsJsonAsync("/api/auth/login?useCookies=true", credentials);
        response.StatusCode.Should().Be(HttpStatusCode.OK);
        return response.Headers.GetValues("Set-Cookie").Single(c => c.StartsWith(".AspNetCore.Identity.Application=")).Split(';')[0];
    }

    private static Task<HttpResponseMessage> SendWithCookieAsync(HttpClient client, HttpMethod method, string url, string cookie) =>
        client.SendAsync(new HttpRequestMessage(method, url) { Headers = { { "Cookie", cookie } } });
}
