using System.Net;
using System.Net.Http.Json;
using System.Text;
using FluentAssertions;
using MatForge.Application.Features.Measurements;
using Microsoft.AspNetCore.Mvc;

namespace MatForge.IntegrationTests.Measurements;

[Collection("Database")]
public class MeasurementTests(DatabaseFixture fixture)
{
    private static readonly DateOnly Today = DateOnly.FromDateTime(DateTime.Now);
    private static readonly DateOnly Day1 = new(2026, 3, 1);
    private static readonly DateOnly Day2 = new(2026, 3, 15);
    private static readonly DateOnly Day3 = new(2026, 4, 1);

    [Fact]
    public async Task Create_returns_201_with_location_and_the_measurement()
    {
        var user = await fixture.CreateLoggedInUserAsync();

        var response = await user.Client.PostAsJsonAsync("/api/measurements",
            new { date = Day1, weightKg = 81.25m, heightCm = 181.5m, bodyFatPercent = 18.5m });

        response.StatusCode.Should().Be(HttpStatusCode.Created);
        var measurement = await response.Content.ReadFromJsonAsync<MeasurementDto>();
        response.Headers.Location!.ToString().Should().Be($"/api/measurements/{measurement!.Id}");
        measurement.Should().Be(new MeasurementDto(measurement.Id, Day1, 81.25m, 181.5m, 18.5m));
        (await ListAsync(user, "")).Should().Equal(measurement);
    }

    [Theory]
    [InlineData("weightKg", "81.4")]
    [InlineData("heightCm", "181")]
    [InlineData("bodyFatPercent", "18.5")]
    public async Task One_value_alone_is_accepted(string field, string value)
    {
        var user = await fixture.CreateLoggedInUserAsync();

        var response = await PostJsonAsync(user, $$"""{ "date": "2026-03-01", "{{field}}": {{value}} }""");

        response.StatusCode.Should().Be(HttpStatusCode.Created);
    }

    [Fact]
    public async Task Measurement_without_any_value_returns_400_on_weight_kg()
    {
        var user = await fixture.CreateLoggedInUserAsync();

        var response = await user.Client.PostAsJsonAsync("/api/measurements", new { date = Day1 });

        await ExpectValidationErrorAsync(response, "weightKg");
    }

    [Theory]
    [InlineData("weightKg", "20")]
    [InlineData("weightKg", "300")]
    [InlineData("heightCm", "100")]
    [InlineData("heightCm", "250")]
    [InlineData("bodyFatPercent", "2")]
    [InlineData("bodyFatPercent", "60")]
    public async Task Values_at_the_range_limits_are_accepted(string field, string value)
    {
        var user = await fixture.CreateLoggedInUserAsync();

        var response = await PostJsonAsync(user, $$"""{ "date": "2026-03-01", "{{field}}": {{value}} }""");

        response.StatusCode.Should().Be(HttpStatusCode.Created);
    }

    [Theory]
    [InlineData("weightKg", "19.99")]
    [InlineData("weightKg", "300.01")]
    [InlineData("heightCm", "99.9")]
    [InlineData("heightCm", "250.1")]
    [InlineData("bodyFatPercent", "1.9")]
    [InlineData("bodyFatPercent", "60.1")]
    public async Task Values_beyond_the_range_limits_return_400_on_the_field(string field, string value)
    {
        var user = await fixture.CreateLoggedInUserAsync();

        var response = await PostJsonAsync(user, $$"""{ "date": "2026-03-01", "{{field}}": {{value}} }""");

        await ExpectValidationErrorAsync(response, field);
    }

    [Theory]
    [InlineData("weightKg", "81.255")]
    [InlineData("heightCm", "180.55")]
    [InlineData("bodyFatPercent", "18.55")]
    public async Task More_decimals_than_the_column_holds_return_400_on_the_field(string field, string value)
    {
        var user = await fixture.CreateLoggedInUserAsync();

        var response = await PostJsonAsync(user, $$"""{ "date": "2026-03-01", "{{field}}": {{value}} }""");

        await ExpectValidationErrorAsync(response, field);
    }

    [Fact]
    public async Task Date_after_today_returns_400_and_today_is_accepted()
    {
        var user = await fixture.CreateLoggedInUserAsync();

        await ExpectValidationErrorAsync(
            await user.Client.PostAsJsonAsync("/api/measurements", new { date = Today.AddDays(1), weightKg = 81m }), "date");
        (await user.Client.PostAsJsonAsync("/api/measurements", new { date = Today, weightKg = 81m })).StatusCode
            .Should().Be(HttpStatusCode.Created);
    }

    [Fact]
    public async Task Measurement_without_a_date_returns_400_on_date()
    {
        var user = await fixture.CreateLoggedInUserAsync();

        var response = await user.Client.PostAsJsonAsync("/api/measurements", new { weightKg = 81m });

        await ExpectValidationErrorAsync(response, "date");
    }

    [Fact]
    public async Task Create_on_a_date_that_has_an_entry_returns_409()
    {
        var user = await fixture.CreateLoggedInUserAsync();
        await CreateAsync(user, Day1, 81m);

        var response = await user.Client.PostAsJsonAsync("/api/measurements", new { date = Day1, heightCm = 181m });

        response.StatusCode.Should().Be(HttpStatusCode.Conflict);
        (await response.Content.ReadFromJsonAsync<ProblemDetails>())!.Detail.Should().NotBeNullOrEmpty();
    }

    [Fact]
    public async Task Another_users_entry_on_the_same_date_is_no_conflict()
    {
        var userA = await fixture.CreateLoggedInUserAsync();
        var userB = await fixture.CreateLoggedInUserAsync();
        await CreateAsync(userA, Day1, 81m);

        var response = await userB.Client.PostAsJsonAsync("/api/measurements", new { date = Day1, weightKg = 70m });

        response.StatusCode.Should().Be(HttpStatusCode.Created);
    }

    [Fact]
    public async Task Update_replaces_the_values_and_keeps_its_own_date()
    {
        var user = await fixture.CreateLoggedInUserAsync();
        var created = await CreateAsync(user, Day1, 81m);

        var response = await user.Client.PutAsJsonAsync($"/api/measurements/{created.Id}",
            new { date = Day1, heightCm = 181.5m, bodyFatPercent = 17.5m });

        response.StatusCode.Should().Be(HttpStatusCode.OK);
        var expected = new MeasurementDto(created.Id, Day1, null, 181.5m, 17.5m);
        (await response.Content.ReadFromJsonAsync<MeasurementDto>()).Should().Be(expected);
        (await ListAsync(user, "")).Should().Equal(expected);
    }

    [Fact]
    public async Task Update_can_move_an_entry_to_a_free_date()
    {
        var user = await fixture.CreateLoggedInUserAsync();
        var created = await CreateAsync(user, Day1, 81m);

        var response = await user.Client.PutAsJsonAsync($"/api/measurements/{created.Id}", new { date = Day2, weightKg = 81m });

        response.StatusCode.Should().Be(HttpStatusCode.OK);
        (await ListAsync(user, "")).Select(m => m.Date).Should().Equal(Day2);
    }

    [Fact]
    public async Task Update_to_the_date_of_another_entry_returns_409_and_changes_nothing()
    {
        var user = await fixture.CreateLoggedInUserAsync();
        var first = await CreateAsync(user, Day1, 81m);
        var second = await CreateAsync(user, Day2, 80m);

        var response = await user.Client.PutAsJsonAsync($"/api/measurements/{second.Id}", new { date = Day1, weightKg = 80m });

        response.StatusCode.Should().Be(HttpStatusCode.Conflict);
        (await ListAsync(user, "")).Should().Equal(first, second);
    }

    [Fact]
    public async Task List_is_ordered_by_date_ascending()
    {
        var user = await fixture.CreateLoggedInUserAsync();
        await CreateAsync(user, Day3, 79m);
        await CreateAsync(user, Day1, 81m);
        await CreateAsync(user, Day2, 80m);

        (await ListAsync(user, "")).Select(m => m.Date).Should().Equal(Day1, Day2, Day3);
    }

    [Theory]
    [InlineData("?from=2026-03-01&to=2026-03-15", new[] { "2026-03-01", "2026-03-15" })]
    [InlineData("?from=2026-03-02&to=2026-03-31", new[] { "2026-03-15" })]
    [InlineData("?from=2026-03-15", new[] { "2026-03-15", "2026-04-01" })]
    [InlineData("?to=2026-03-15", new[] { "2026-03-01", "2026-03-15" })]
    [InlineData("?from=2026-03-15&to=2026-03-15", new[] { "2026-03-15" })]
    public async Task Date_filters_are_inclusive_and_work_alone(string query, string[] dates)
    {
        var user = await fixture.CreateLoggedInUserAsync();
        await CreateAsync(user, Day1, 81m);
        await CreateAsync(user, Day2, 80m);
        await CreateAsync(user, Day3, 79m);

        (await ListAsync(user, query)).Select(m => m.Date.ToString("yyyy-MM-dd")).Should().Equal(dates);
    }

    [Fact]
    public async Task To_before_from_returns_400_on_to()
    {
        var user = await fixture.CreateLoggedInUserAsync();

        var response = await user.Client.GetAsync("/api/measurements?from=2026-03-15&to=2026-03-14");

        await ExpectValidationErrorAsync(response, "to");
    }

    [Fact]
    public async Task Delete_returns_204_and_removes_the_entry()
    {
        var user = await fixture.CreateLoggedInUserAsync();
        var created = await CreateAsync(user, Day1, 81m);

        (await user.Client.DeleteAsync($"/api/measurements/{created.Id}")).StatusCode.Should().Be(HttpStatusCode.NoContent);

        (await ListAsync(user, "")).Should().BeEmpty();
    }

    [Fact]
    public async Task Unknown_measurement_returns_404()
    {
        var user = await fixture.CreateLoggedInUserAsync();

        (await user.Client.PutAsJsonAsync("/api/measurements/0", new { date = Day1, weightKg = 81m })).StatusCode
            .Should().Be(HttpStatusCode.NotFound);
        (await user.Client.DeleteAsync("/api/measurements/0")).StatusCode.Should().Be(HttpStatusCode.NotFound);
    }

    [Fact]
    public async Task Requests_without_login_return_401()
    {
        var client = fixture.ApiFactory.CreateClient();
        var body = new { date = Day1, weightKg = 81m };

        (await client.GetAsync("/api/measurements")).StatusCode.Should().Be(HttpStatusCode.Unauthorized);
        (await client.PostAsJsonAsync("/api/measurements", body)).StatusCode.Should().Be(HttpStatusCode.Unauthorized);
        (await client.PutAsJsonAsync("/api/measurements/1", body)).StatusCode.Should().Be(HttpStatusCode.Unauthorized);
        (await client.DeleteAsync("/api/measurements/1")).StatusCode.Should().Be(HttpStatusCode.Unauthorized);
    }

    [Fact]
    public async Task Other_user_cannot_list_update_or_delete_a_measurement()
    {
        var userA = await fixture.CreateLoggedInUserAsync();
        var userB = await fixture.CreateLoggedInUserAsync();
        var created = await CreateAsync(userA, Day1, 81m);

        (await ListAsync(userB, "")).Should().BeEmpty();
        (await ListAsync(userB, "?from=2026-03-01&to=2026-03-01")).Should().BeEmpty();
        (await userB.Client.PutAsJsonAsync($"/api/measurements/{created.Id}", new { date = Day2, weightKg = 60m })).StatusCode
            .Should().Be(HttpStatusCode.NotFound);
        (await userB.Client.DeleteAsync($"/api/measurements/{created.Id}")).StatusCode.Should().Be(HttpStatusCode.NotFound);

        (await ListAsync(userA, "")).Should().Equal(created);
    }

    private static Task<HttpResponseMessage> PostJsonAsync(LoggedInUser user, string json) =>
        user.Client.PostAsync("/api/measurements", new StringContent(json, Encoding.UTF8, "application/json"));

    private static async Task ExpectValidationErrorAsync(HttpResponseMessage response, string key)
    {
        response.StatusCode.Should().Be(HttpStatusCode.BadRequest);
        (await response.Content.ReadFromJsonAsync<ValidationProblemDetails>())!.Errors.Keys.Should().Equal(key);
    }

    private static async Task<MeasurementDto> CreateAsync(LoggedInUser user, DateOnly date, decimal weightKg)
    {
        var response = await user.Client.PostAsJsonAsync("/api/measurements", new { date, weightKg });
        response.StatusCode.Should().Be(HttpStatusCode.Created);
        return (await response.Content.ReadFromJsonAsync<MeasurementDto>())!;
    }

    private static async Task<List<MeasurementDto>> ListAsync(LoggedInUser user, string query) =>
        (await user.Client.GetFromJsonAsync<List<MeasurementDto>>($"/api/measurements{query}"))!;
}
