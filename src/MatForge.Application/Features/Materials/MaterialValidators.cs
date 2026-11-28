using FluentValidation;
using MatForge.Data;
using Microsoft.EntityFrameworkCore;

namespace MatForge.Application.Features.Materials;

// Rules that need only the request
public class MaterialRequestFieldsValidator : AbstractValidator<MaterialRequest>
{
    public MaterialRequestFieldsValidator()
    {
        // Only web links, which also keeps javascript: and other schemes out of the page
        RuleFor(r => r.Url)
            .Must(IsWebUrl)
            .WithMessage("Enter a full link starting with http:// or https://.");
    }

    private static bool IsWebUrl(string url) =>
        Uri.TryCreate(url, UriKind.Absolute, out var uri)
        && (uri.Scheme == Uri.UriSchemeHttp || uri.Scheme == Uri.UriSchemeHttps)
        && uri.Host.Length > 0;
}

public class MaterialRequestValidator : AbstractValidator<MaterialRequest>
{
    public MaterialRequestValidator(AppDbContext db)
    {
        Include(new MaterialRequestFieldsValidator());

        RuleFor(r => r.CategoryId).CustomAsync(async (categoryId, context, cancellationToken) =>
        {
            if (categoryId != null && !await db.MaterialCategories.AnyAsync(c => c.Id == categoryId, cancellationToken))
            {
                context.AddFailure("Choose a category.");
            }
        });
    }
}

public class MaterialListQueryValidator : AbstractValidator<MaterialListQuery>
{
    public MaterialListQueryValidator(AppDbContext db)
    {
        RuleFor(q => q.CategoryId).CustomAsync(async (categoryId, context, cancellationToken) =>
        {
            if (categoryId != null && !await db.MaterialCategories.AnyAsync(c => c.Id == categoryId, cancellationToken))
            {
                context.AddFailure("Choose a category.");
            }
        });
    }
}
