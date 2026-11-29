using MatForge.Application.Common;
using MatForge.Data;
using MatForge.Data.Entities;
using Microsoft.EntityFrameworkCore;

namespace MatForge.Application.Features.Measurements;

public class MeasurementService(AppDbContext db, ICurrentUser currentUser) : IMeasurementService
{
    private Guid UserId => currentUser.UserId ?? throw new InvalidOperationException("No user is logged in.");

    // For GET /api/measurements (oldest first)
    public async Task<List<MeasurementDto>> GetAllAsync(MeasurementListQuery query, CancellationToken cancellationToken)
    {
        var measurements = await db.BodyMeasurements
            .AsNoTracking()
            .Where(m => query.From == null || m.Date >= query.From)
            .Where(m => query.To == null || m.Date <= query.To)
            .OrderBy(m => m.Date)
            .ToListAsync(cancellationToken);

        return measurements.Select(MeasurementMapper.ToDto).ToList();
    }

    // For POST /api/measurements
    public async Task<MeasurementDto> CreateAsync(MeasurementRequest request, CancellationToken cancellationToken)
    {
        await EnsureDateIsFreeAsync(request.Date!.Value, null, cancellationToken);

        var measurement = MeasurementMapper.ToEntity(request);
        measurement.UserId = UserId;
        measurement.CreatedAtUtc = DateTime.UtcNow;

        db.BodyMeasurements.Add(measurement);
        await db.SaveChangesAsync(cancellationToken);

        return MeasurementMapper.ToDto(measurement);
    }

    // For PUT /api/measurements/{id}
    public async Task<MeasurementDto> UpdateAsync(int id, MeasurementRequest request, CancellationToken cancellationToken)
    {
        var measurement = await FindAsync(id, cancellationToken);
        await EnsureDateIsFreeAsync(request.Date!.Value, id, cancellationToken);

        measurement.Date = request.Date.Value;
        measurement.WeightKg = request.WeightKg;
        measurement.HeightCm = request.HeightCm;
        measurement.BodyFatPercent = request.BodyFatPercent;

        await db.SaveChangesAsync(cancellationToken);

        return MeasurementMapper.ToDto(measurement);
    }

    // For DELETE /api/measurements/{id}
    public async Task DeleteAsync(int id, CancellationToken cancellationToken)
    {
        var measurement = await FindAsync(id, cancellationToken);

        db.BodyMeasurements.Remove(measurement);
        await db.SaveChangesAsync(cancellationToken);
    }

    private async Task<BodyMeasurement> FindAsync(int id, CancellationToken cancellationToken) =>
        await db.BodyMeasurements.SingleOrDefaultAsync(m => m.Id == id, cancellationToken)
        ?? throw new NotFoundException("Measurement not found.");

    private async Task EnsureDateIsFreeAsync(DateOnly date, int? exceptId, CancellationToken cancellationToken)
    {
        if (await db.BodyMeasurements.AnyAsync(m => m.Date == date && m.Id != exceptId, cancellationToken))
        {
            throw new ConflictException("You already have a measurement on this date. Edit that entry instead.");
        }
    }
}
