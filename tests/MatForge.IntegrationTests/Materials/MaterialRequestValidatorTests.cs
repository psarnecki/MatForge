using FluentAssertions;
using MatForge.Application.Features.Materials;
using Microsoft.EntityFrameworkCore;

namespace MatForge.IntegrationTests.Materials;

// Runs the validator directly against the container database (no HTTP)
[Collection("Database")]
public class MaterialRequestValidatorTests(DatabaseFixture fixture)
{
    private const int UnknownId = 0;

    [Fact]
    public async Task Material_with_a_known_category_passes()
    {
        var errors = await ValidateAsync(Material(await CategoryIdAsync("guard")));

        errors.Should().BeEmpty();
    }

    [Fact]
    public async Task Material_without_a_category_passes()
    {
        var errors = await ValidateAsync(Material(null));

        errors.Should().BeEmpty();
    }

    [Fact]
    public async Task Unknown_category_fails_on_category_id()
    {
        var errors = await ValidateAsync(Material(UnknownId));

        errors.Should().Equal("CategoryId");
    }

    [Fact]
    public async Task Field_rules_run_as_part_of_this_validator()
    {
        var request = new MaterialRequest { Title = "Armbar", Url = "javascript:alert(1)", CategoryId = UnknownId };

        var errors = await ValidateAsync(request);

        errors.Should().Equal("Url", "CategoryId");
    }

    private static MaterialRequest Material(int? categoryId) =>
        new() { Title = "Armbar", Url = "https://www.youtube.com/watch?v=abc", CategoryId = categoryId };

    private async Task<int> CategoryIdAsync(string code)
    {
        await using var db = fixture.CreateDbContext();
        return await db.MaterialCategories.Where(c => c.Code == code).Select(c => c.Id).SingleAsync();
    }

    private async Task<List<string>> ValidateAsync(MaterialRequest request)
    {
        await using var db = fixture.CreateDbContext(Guid.NewGuid());
        var result = await new MaterialRequestValidator(db).ValidateAsync(request);
        return result.Errors.Select(e => e.PropertyName).ToList();
    }
}
