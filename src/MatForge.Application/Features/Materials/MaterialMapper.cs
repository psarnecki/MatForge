using MatForge.Data.Entities;
using Riok.Mapperly.Abstractions;

namespace MatForge.Application.Features.Materials;

[Mapper]
public static partial class MaterialMapper
{
    [MapperRequiredMapping(RequiredMappingStrategy.Target)]
    public static partial MaterialDto ToDto(Material material);

    // The service sets the owner, the creation time and the source detected from the URL
    [MapperIgnoreTarget(nameof(Material.Id))]
    [MapperIgnoreTarget(nameof(Material.UserId))]
    [MapperIgnoreTarget(nameof(Material.User))]
    [MapperIgnoreTarget(nameof(Material.CreatedAtUtc))]
    [MapperIgnoreTarget(nameof(Material.Source))]
    [MapperIgnoreTarget(nameof(Material.Category))]
    public static partial Material ToEntity(MaterialRequest request);
}
