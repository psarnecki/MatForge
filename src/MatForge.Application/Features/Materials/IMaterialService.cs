namespace MatForge.Application.Features.Materials;

public interface IMaterialService
{
    Task<List<MaterialDto>> GetAllAsync(MaterialListQuery query, CancellationToken cancellationToken);
    Task<MaterialDto> CreateAsync(MaterialRequest request, CancellationToken cancellationToken);
    Task<MaterialDto> UpdateAsync(int id, MaterialRequest request, CancellationToken cancellationToken);
    Task<MaterialDto> UpdateStatusAsync(int id, MaterialStatusRequest request, CancellationToken cancellationToken);
    Task DeleteAsync(int id, CancellationToken cancellationToken);
}
