using MatForge.Application.Common;
using MatForge.Data;
using MatForge.Data.Entities;
using Microsoft.EntityFrameworkCore;

namespace MatForge.Application.Features.Materials;

public class MaterialService(AppDbContext db, ICurrentUser currentUser) : IMaterialService
{
    private Guid UserId => currentUser.UserId ?? throw new InvalidOperationException("No user is logged in.");

    // For GET /api/materials (newest first)
    public async Task<List<MaterialDto>> GetAllAsync(MaterialListQuery query, CancellationToken cancellationToken)
    {
        var materials = await db.Materials
            .AsNoTracking()
            .Where(m => query.Status == null || m.Status == query.Status)
            .Where(m => query.CategoryId == null || m.CategoryId == query.CategoryId)
            .OrderByDescending(m => m.Id)
            .ToListAsync(cancellationToken);

        return materials.Select(MaterialMapper.ToDto).ToList();
    }

    // For POST /api/materials (rules checked by MaterialRequestValidator)
    public async Task<MaterialDto> CreateAsync(MaterialRequest request, CancellationToken cancellationToken)
    {
        var material = MaterialMapper.ToEntity(request);
        material.Source = SourceDetector.Detect(request.Url);
        material.UserId = UserId;
        material.CreatedAtUtc = DateTime.UtcNow;

        db.Materials.Add(material);
        await db.SaveChangesAsync(cancellationToken);

        return MaterialMapper.ToDto(material);
    }

    // For PUT /api/materials/{id} (replaces the material and detects the source again)
    public async Task<MaterialDto> UpdateAsync(int id, MaterialRequest request, CancellationToken cancellationToken)
    {
        var material = await FindAsync(id, cancellationToken);

        material.Title = request.Title;
        material.Url = request.Url;
        material.Source = SourceDetector.Detect(request.Url);
        material.CategoryId = request.CategoryId;
        material.Status = request.Status;
        material.Notes = request.Notes;

        await db.SaveChangesAsync(cancellationToken);

        return MaterialMapper.ToDto(material);
    }

    // For PATCH /api/materials/{id}/status
    public async Task<MaterialDto> UpdateStatusAsync(int id, MaterialStatusRequest request, CancellationToken cancellationToken)
    {
        var material = await FindAsync(id, cancellationToken);

        material.Status = request.Status!.Value;
        await db.SaveChangesAsync(cancellationToken);

        return MaterialMapper.ToDto(material);
    }

    // For DELETE /api/materials/{id}
    public async Task DeleteAsync(int id, CancellationToken cancellationToken)
    {
        var material = await FindAsync(id, cancellationToken);

        db.Materials.Remove(material);
        await db.SaveChangesAsync(cancellationToken);
    }

    private async Task<Material> FindAsync(int id, CancellationToken cancellationToken) =>
        await db.Materials.SingleOrDefaultAsync(m => m.Id == id, cancellationToken)
        ?? throw new NotFoundException("Material not found.");
}
