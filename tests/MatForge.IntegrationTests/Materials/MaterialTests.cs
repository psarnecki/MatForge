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
    [InlineData("youtube.com/watch?v=abc")]
    [InlineData("javascript:alert(1)")]
    public async Task Url_that_is_not_an_absolute_web_link_returns_400(string url)
    {
        var user = await fixture.CreateLoggedInUserAsync();

        var response = await user.Client.PostAsJsonAsync("/api/materials", new { title = "Armbar", url });

        await ExpectValidationErrorAsync(response, "url");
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

    private async Task<int> CategoryIdAsync(string code)
    {
        await using var db = fixture.CreateDbContext();
        return await db.MaterialCategories.Where(c => c.Code == code).Select(c => c.Id).SingleAsync();
    }
}
