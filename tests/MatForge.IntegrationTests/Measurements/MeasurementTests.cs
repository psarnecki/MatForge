using System.Net;
using System.Net.Http.Json;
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

    [Fact]
    public async Task Measurement_without_any_value_returns_400_on_weight_kg()
    {
        var user = await fixture.CreateLoggedInUserAsync();

        var response = await user.Client.PostAsJsonAsync("/api/measurements", new { date = Day1 });

        await ExpectValidationErrorAsync(response, "weightKg");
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
    public async Task To_before_from_returns_400_on_to()
    {
        var user = await fixture.CreateLoggedInUserAsync();

        var response = await user.Client.GetAsync("/api/measurements?from=2026-03-15&to=2026-03-14");

        await ExpectValidationErrorAsync(response, "to");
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
