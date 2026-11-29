using System.Net;
using System.Net.Http.Json;
using System.Text.Json;
using System.Text.Json.Nodes;
using System.Text.Json.Serialization;
using FluentAssertions;
using MatForge.Application.Features.Materials;
using MatForge.Data.Enums;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace MatForge.IntegrationTests.Materials;

[Collection("Database")]
public class MaterialTests(DatabaseFixture fixture)
{
    private static readonly JsonSerializerOptions Json = new(JsonSerializerDefaults.Web)
    {
        Converters = { new JsonStringEnumConverter() }
    };

    private const string YouTubeUrl = "https://www.youtube.com/watch?v=abc";

    [Fact]
    public async Task Create_returns_201_with_location_detected_source_and_saved_status()
    {
        var user = await fixture.CreateLoggedInUserAsync();
        var guardId = await CategoryIdAsync("guard");

        var response = await user.Client.PostAsJsonAsync("/api/materials",
            new { title = "Closed guard basics", url = YouTubeUrl, categoryId = guardId, notes = "Watch twice" });

        response.StatusCode.Should().Be(HttpStatusCode.Created);
        var material = await response.Content.ReadFromJsonAsync<MaterialDto>(Json);
        response.Headers.Location!.ToString().Should().Be($"/api/materials/{material!.Id}");
        material.Should().Be(new MaterialDto(material.Id, "Closed guard basics", YouTubeUrl, MaterialSource.YouTube, guardId,
            MaterialStatus.Saved, "Watch twice"));
    }

    [Fact]
    public async Task Source_sent_by_the_client_is_ignored()
    {
        var user = await fixture.CreateLoggedInUserAsync();

        var material = await CreateAsync(user, new { title = "Armbar", url = "https://fb.watch/abc/", source = "TikTok" });

        material.Source.Should().Be(MaterialSource.Facebook);
    }

    [Fact]
    public async Task Create_keeps_the_status_sent_by_the_client()
    {
        var user = await fixture.CreateLoggedInUserAsync();

        var material = await CreateAsync(user, new { title = "Armbar", url = YouTubeUrl, status = "Practiced" });

        material.Status.Should().Be(MaterialStatus.Practiced);
    }

    [Fact]
    public async Task Update_replaces_the_fields_and_detects_the_source_again()
    {
        var user = await fixture.CreateLoggedInUserAsync();
        var created = await CreateAsync(user,
            new { title = "Armbar", url = YouTubeUrl, categoryId = await CategoryIdAsync("guard"), status = "Watched", notes = "Old" });

        var response = await user.Client.PutAsJsonAsync($"/api/materials/{created.Id}",
            new { title = "Escape drills", url = "https://vm.tiktok.com/abc/" });

        response.StatusCode.Should().Be(HttpStatusCode.OK);
        var expected = new MaterialDto(created.Id, "Escape drills", "https://vm.tiktok.com/abc/", MaterialSource.TikTok, null,
            MaterialStatus.Saved, null);
        (await response.Content.ReadFromJsonAsync<MaterialDto>(Json)).Should().Be(expected);
        (await ListAsync(user, "")).Should().Equal(expected);
    }

    [Fact]
    public async Task Patch_status_changes_only_the_status()
    {
        var user = await fixture.CreateLoggedInUserAsync();
        var created = await CreateAsync(user,
            new { title = "Armbar", url = YouTubeUrl, categoryId = await CategoryIdAsync("submissions"), notes = "Grips" });

        var response = await user.Client.PatchAsJsonAsync($"/api/materials/{created.Id}/status", new { status = "Mastered" });

        response.StatusCode.Should().Be(HttpStatusCode.OK);
        var expected = created with { Status = MaterialStatus.Mastered };
        (await response.Content.ReadFromJsonAsync<MaterialDto>(Json)).Should().Be(expected);
        (await ListAsync(user, "")).Should().Equal(expected);
    }

    [Theory]
    [InlineData("{}", "status")]
    [InlineData("{\"status\":null}", "status")]
    [InlineData("{\"status\":\"Done\"}", "$.status")]
    [InlineData("{\"status\":1}", "$.status")]
    public async Task Patch_with_a_missing_or_invalid_status_returns_400(string json, string key)
    {
        var user = await fixture.CreateLoggedInUserAsync();
        var created = await CreateAsync(user, new { title = "Armbar", url = YouTubeUrl });

        var response = await user.Client.PatchAsync($"/api/materials/{created.Id}/status", JsonContent.Create(JsonNode.Parse(json)));

        response.StatusCode.Should().Be(HttpStatusCode.BadRequest);
        (await response.Content.ReadFromJsonAsync<ValidationProblemDetails>())!.Errors.Keys.Should().Contain(key);
        (await ListAsync(user, "")).Single().Status.Should().Be(MaterialStatus.Saved);
    }

    [Fact]
    public async Task Delete_returns_204_and_removes_the_material()
    {
        var user = await fixture.CreateLoggedInUserAsync();
        var created = await CreateAsync(user, new { title = "Armbar", url = YouTubeUrl });

        (await user.Client.DeleteAsync($"/api/materials/{created.Id}")).StatusCode.Should().Be(HttpStatusCode.NoContent);

        (await ListAsync(user, "")).Should().BeEmpty();
    }

    [Fact]
    public async Task List_is_newest_first_and_filters_by_status_category_or_both()
    {
        var user = await fixture.CreateLoggedInUserAsync();
        var guardId = await CategoryIdAsync("guard");
        var escapesId = await CategoryIdAsync("escapes");
        var savedGuard = await CreateAsync(user, new { title = "A", url = YouTubeUrl, categoryId = guardId });
        var watchedGuard = await CreateAsync(user, new { title = "B", url = YouTubeUrl, categoryId = guardId, status = "Watched" });
        var watchedEscapes = await CreateAsync(user, new { title = "C", url = YouTubeUrl, categoryId = escapesId, status = "Watched" });
        var watchedNoCategory = await CreateAsync(user, new { title = "D", url = YouTubeUrl, status = "Watched" });

        (await ListIdsAsync(user, "")).Should().Equal(watchedNoCategory.Id, watchedEscapes.Id, watchedGuard.Id, savedGuard.Id);
        (await ListIdsAsync(user, "?status=Watched")).Should().Equal(watchedNoCategory.Id, watchedEscapes.Id, watchedGuard.Id);
        (await ListIdsAsync(user, $"?categoryId={guardId}")).Should().Equal(watchedGuard.Id, savedGuard.Id);
        (await ListIdsAsync(user, $"?status=Watched&categoryId={guardId}")).Should().Equal(watchedGuard.Id);
        (await ListIdsAsync(user, "?status=Mastered")).Should().BeEmpty();
    }

    [Theory]
    [InlineData("?categoryId=0", "categoryId")]
    [InlineData("?status=Done", "status")]
    [InlineData("?status=9", "status")]
    public async Task List_with_an_unknown_filter_value_returns_400(string query, string key)
    {
        var user = await fixture.CreateLoggedInUserAsync();

        var response = await user.Client.GetAsync($"/api/materials{query}");

        await ExpectValidationErrorAsync(response, key);
    }

    [Fact]
    public async Task Unknown_category_returns_400_on_category_id()
    {
        var user = await fixture.CreateLoggedInUserAsync();

        var response = await user.Client.PostAsJsonAsync("/api/materials", new { title = "Armbar", url = YouTubeUrl, categoryId = 0 });

        await ExpectValidationErrorAsync(response, "categoryId");
    }

    [Theory]
    [InlineData("youtube.com/watch?v=abc")]
    [InlineData("javascript:alert(1)")]
    [InlineData("ftp://example.org/armbar.mp4")]
    public async Task Url_that_is_not_an_absolute_web_link_returns_400(string url)
    {
        var user = await fixture.CreateLoggedInUserAsync();

        var response = await user.Client.PostAsJsonAsync("/api/materials", new { title = "Armbar", url });

        await ExpectValidationErrorAsync(response, "url");
    }

    [Theory]
    [InlineData("title")]
    [InlineData("url")]
    public async Task Missing_required_field_returns_400(string field)
    {
        var user = await fixture.CreateLoggedInUserAsync();
        var body = With(new { title = "Armbar", url = YouTubeUrl }, field, null);
        body.Remove(field);

        var response = await user.Client.PostAsJsonAsync("/api/materials", body);

        await ExpectValidationErrorAsync(response, field);
    }

    [Theory]
    [InlineData("title", 200)]
    [InlineData("url", 500)]
    [InlineData("notes", 2000)]
    public async Task Too_long_text_returns_400_and_the_limit_is_saved(string field, int maxLength)
    {
        var user = await fixture.CreateLoggedInUserAsync();
        var body = new { title = "Armbar", url = YouTubeUrl };

        var response = await user.Client.PostAsJsonAsync("/api/materials", With(body, field, TextOfLength(field, maxLength + 1)));

        await ExpectValidationErrorAsync(response, field);
        await CreateAsync(user, With(body, field, TextOfLength(field, maxLength)));
    }

    [Fact]
    public async Task Update_runs_the_same_validation()
    {
        var user = await fixture.CreateLoggedInUserAsync();
        var created = await CreateAsync(user, new { title = "Armbar", url = YouTubeUrl });

        var response = await user.Client.PutAsJsonAsync($"/api/materials/{created.Id}", new { title = "Armbar", url = "javascript:alert(1)" });

        await ExpectValidationErrorAsync(response, "url");
    }

    [Fact]
    public async Task Unknown_material_returns_404()
    {
        var user = await fixture.CreateLoggedInUserAsync();
        var body = new { title = "Armbar", url = YouTubeUrl };

        (await user.Client.PutAsJsonAsync("/api/materials/0", body)).StatusCode.Should().Be(HttpStatusCode.NotFound);
        (await user.Client.PatchAsJsonAsync("/api/materials/0/status", new { status = "Watched" })).StatusCode
            .Should().Be(HttpStatusCode.NotFound);
        (await user.Client.DeleteAsync("/api/materials/0")).StatusCode.Should().Be(HttpStatusCode.NotFound);
    }

    [Fact]
    public async Task Requests_without_login_return_401()
    {
        var client = fixture.ApiFactory.CreateClient();
        var body = new { title = "Armbar", url = YouTubeUrl };

        (await client.GetAsync("/api/materials")).StatusCode.Should().Be(HttpStatusCode.Unauthorized);
        (await client.PostAsJsonAsync("/api/materials", body)).StatusCode.Should().Be(HttpStatusCode.Unauthorized);
        (await client.PutAsJsonAsync("/api/materials/1", body)).StatusCode.Should().Be(HttpStatusCode.Unauthorized);
        (await client.PatchAsJsonAsync("/api/materials/1/status", new { status = "Watched" })).StatusCode
            .Should().Be(HttpStatusCode.Unauthorized);
        (await client.DeleteAsync("/api/materials/1")).StatusCode.Should().Be(HttpStatusCode.Unauthorized);
    }

    [Fact]
    public async Task Other_user_cannot_list_update_change_the_status_of_or_delete_a_material()
    {
        var userA = await fixture.CreateLoggedInUserAsync();
        var userB = await fixture.CreateLoggedInUserAsync();
        var created = await CreateAsync(userA, new { title = "Armbar", url = YouTubeUrl, categoryId = await CategoryIdAsync("guard") });

        (await ListAsync(userB, "")).Should().BeEmpty();
        (await ListAsync(userB, $"?categoryId={created.CategoryId}")).Should().BeEmpty();
        (await userB.Client.PutAsJsonAsync($"/api/materials/{created.Id}", new { title = "Taken", url = YouTubeUrl })).StatusCode
            .Should().Be(HttpStatusCode.NotFound);
        (await userB.Client.PatchAsJsonAsync($"/api/materials/{created.Id}/status", new { status = "Mastered" })).StatusCode
            .Should().Be(HttpStatusCode.NotFound);
        (await userB.Client.DeleteAsync($"/api/materials/{created.Id}")).StatusCode.Should().Be(HttpStatusCode.NotFound);

        (await ListAsync(userA, "")).Should().Equal(created);
    }

    // A URL keeps its scheme and host, so only its length changes
    private static string TextOfLength(string field, int length) =>
        field == "url" ? "https://example.org/" + new string('a', length - "https://example.org/".Length) : new string('x', length);

    private static JsonObject With(object body, string field, JsonNode? value)
    {
        var json = JsonSerializer.SerializeToNode(body)!.AsObject();
        json[field] = value;
        return json;
    }

    private static async Task ExpectValidationErrorAsync(HttpResponseMessage response, string key)
    {
        response.StatusCode.Should().Be(HttpStatusCode.BadRequest);
        (await response.Content.ReadFromJsonAsync<ValidationProblemDetails>())!.Errors.Keys.Should().Equal(key);
    }

    private static async Task<MaterialDto> CreateAsync(LoggedInUser user, object body)
    {
        var response = await user.Client.PostAsJsonAsync("/api/materials", body);
        response.StatusCode.Should().Be(HttpStatusCode.Created);
        return (await response.Content.ReadFromJsonAsync<MaterialDto>(Json))!;
    }

    private static async Task<List<MaterialDto>> ListAsync(LoggedInUser user, string query) =>
        (await user.Client.GetFromJsonAsync<List<MaterialDto>>($"/api/materials{query}", Json))!;

    private static async Task<List<int>> ListIdsAsync(LoggedInUser user, string query) =>
        (await ListAsync(user, query)).Select(m => m.Id).ToList();

    private async Task<int> CategoryIdAsync(string code)
    {
        await using var db = fixture.CreateDbContext();
        return await db.MaterialCategories.Where(c => c.Code == code).Select(c => c.Id).SingleAsync();
    }
}
