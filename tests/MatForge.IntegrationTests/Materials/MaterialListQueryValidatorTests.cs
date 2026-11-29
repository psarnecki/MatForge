using FluentAssertions;
using MatForge.Application.Features.Materials;
using MatForge.Data.Enums;
using Microsoft.EntityFrameworkCore;

namespace MatForge.IntegrationTests.Materials;

// Runs the validator directly against the container database (no HTTP)
[Collection("Database")]
public class MaterialListQueryValidatorTests(DatabaseFixture fixture)
{
    private const int UnknownId = 0;

    [Fact]
    public async Task Query_without_filters_passes()
    {
        var errors = await ValidateMessagesAsync(new MaterialListQuery());

        errors.Should().BeEmpty();
    }

    [Fact]
    public async Task Status_and_known_category_pass()
    {
        await using var db = fixture.CreateDbContext();
        var categoryId = await db.MaterialCategories.Where(c => c.Code == "escapes").Select(c => c.Id).SingleAsync();

        var errors = await ValidateMessagesAsync(new MaterialListQuery { Status = MaterialStatus.Watched, CategoryId = categoryId });

        errors.Should().BeEmpty();
    }

    [Fact]
    public async Task Unknown_category_fails_with_the_category_message()
    {
        await using var db = fixture.CreateDbContext(Guid.NewGuid());

        var result = await new MaterialListQueryValidator(db).ValidateAsync(new MaterialListQuery { CategoryId = UnknownId });

        result.Errors.Select(e => (e.PropertyName, e.ErrorMessage)).Should().Equal(("CategoryId", "Choose a category."));
    }

    private async Task<List<string>> ValidateMessagesAsync(MaterialListQuery query)
    {
        await using var db = fixture.CreateDbContext(Guid.NewGuid());
        var result = await new MaterialListQueryValidator(db).ValidateAsync(query);
        return result.Errors.Select(e => e.ErrorMessage).ToList();
    }
}
