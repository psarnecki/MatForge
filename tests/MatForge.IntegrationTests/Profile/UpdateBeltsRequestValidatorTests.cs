using FluentAssertions;
using MatForge.Application.Features.Profile;
using Microsoft.EntityFrameworkCore;

namespace MatForge.IntegrationTests.Profile;

// Runs the validator directly against the container database (no HTTP)
[Collection("Database")]
public class UpdateBeltsRequestValidatorTests(DatabaseFixture fixture)
{
    [Fact]
    public async Task Degree_outside_the_belt_range_fails_on_degree()
    {
        var chosen = await BeltAsync("judo", "black");

        var errors = await ValidateAsync(new BeltRequest(chosen.DisciplineId, chosen.BeltId, 0));

        errors.Should().Equal("Belts[0].Degree");
    }

    private async Task<List<string>> ValidateAsync(params BeltRequest[] belts)
    {
        await using var db = fixture.CreateDbContext();
        var result = await new UpdateBeltsRequestValidator(db).ValidateAsync(new UpdateBeltsRequest { Belts = [..belts] });
        return result.Errors.Select(e => e.PropertyName).ToList();
    }

    private async Task<(int DisciplineId, int BeltId)> BeltAsync(string disciplineCode, string beltCode)
    {
        await using var db = fixture.CreateDbContext();
        var belt = await db.Belts.SingleAsync(b => b.Discipline.Code == disciplineCode && b.Code == beltCode);
        return (belt.DisciplineId, belt.Id);
    }
}
