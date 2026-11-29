namespace MatForge.Application.Features.Measurements;

public interface IMeasurementService
{
    Task<List<MeasurementDto>> GetAllAsync(MeasurementListQuery query, CancellationToken cancellationToken);
    Task<MeasurementDto> CreateAsync(MeasurementRequest request, CancellationToken cancellationToken);
    Task<MeasurementDto> UpdateAsync(int id, MeasurementRequest request, CancellationToken cancellationToken);
    Task DeleteAsync(int id, CancellationToken cancellationToken);
}
