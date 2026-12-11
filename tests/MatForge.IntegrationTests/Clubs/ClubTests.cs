using System.Net;
using System.Net.Http.Json;
using FluentAssertions;
using MatForge.Application.Features.Clubs;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace MatForge.IntegrationTests.Clubs;

[Collection("Database")]
public class ClubTests(DatabaseFixture fixture)
{
    [Fact]
    public async Task Create_returns_201_with_location_and_trimmed_name()
    {
        var user = await fixture.CreateLoggedInUserAsync();

        var response = await user.Client.PostAsJsonAsync("/api/clubs", new { name = "  Gracie Barra  " });

        response.StatusCode.Should().Be(HttpStatusCode.Created);
        var club = await response.Content.ReadFromJsonAsync<ClubDto>();
        club!.Name.Should().Be("Gracie Barra");
        response.Headers.Location!.ToString().Should().Be($"/api/clubs/{club.Id}");
    }

    [Fact]
    public async Task Create_with_existing_name_in_other_case_returns_409()
    {
        var user = await fixture.CreateLoggedInUserAsync();
        await CreateClubAsync(user, "Checkmat");

        var response = await user.Client.PostAsJsonAsync("/api/clubs", new { name = "CHECKMAT" });

        response.StatusCode.Should().Be(HttpStatusCode.Conflict);
        (await response.Content.ReadFromJsonAsync<ProblemDetails>())!.Detail.Should().NotBeNullOrEmpty();
    }

    [Fact]
    public async Task Delete_of_club_used_by_a_session_returns_409()
    {
        var user = await fixture.CreateLoggedInUserAsync();
        int clubId;
        await using (var db = fixture.CreateDbContext())
        {
            await TestData.AddUserWithFullDataAsync(db, user.Id);
            clubId = await db.Clubs.IgnoreQueryFilters().Where(c => c.UserId == user.Id).Select(c => c.Id).SingleAsync();
        }

        var response = await user.Client.DeleteAsync($"/api/clubs/{clubId}");

        response.StatusCode.Should().Be(HttpStatusCode.Conflict);
        (await response.Content.ReadFromJsonAsync<ProblemDetails>())!.Detail.Should().Contain("Test Club");
    }

    [Fact]
    public async Task Other_user_cannot_see_rename_or_delete_a_club()
    {
        var userA = await fixture.CreateLoggedInUserAsync();
        var userB = await fixture.CreateLoggedInUserAsync();
        var club = await CreateClubAsync(userA, "Private Club");

        (await userB.Client.GetFromJsonAsync<List<ClubDto>>("/api/clubs")).Should().BeEmpty();
        (await userB.Client.PutAsJsonAsync($"/api/clubs/{club.Id}", new { name = "Taken" }))
            .StatusCode.Should().Be(HttpStatusCode.NotFound);
        (await userB.Client.DeleteAsync($"/api/clubs/{club.Id}")).StatusCode.Should().Be(HttpStatusCode.NotFound);

        (await userA.Client.GetFromJsonAsync<List<ClubDto>>("/api/clubs")).Should().Equal(club);
    }

    private static async Task<ClubDto> CreateClubAsync(LoggedInUser user, string name)
    {
        var response = await user.Client.PostAsJsonAsync("/api/clubs", new { name });
        response.EnsureSuccessStatusCode();
        return (await response.Content.ReadFromJsonAsync<ClubDto>())!;
    }
}
