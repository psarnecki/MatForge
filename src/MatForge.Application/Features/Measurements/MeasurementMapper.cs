using MatForge.Data.Entities;
using Riok.Mapperly.Abstractions;

namespace MatForge.Application.Features.Measurements;

[Mapper]
public static partial class MeasurementMapper
{
    [MapperRequiredMapping(RequiredMappingStrategy.Target)]
    public static partial MeasurementDto ToDto(BodyMeasurement measurement);

    // The service sets the owner and the creation time
    [MapperIgnoreTarget(nameof(BodyMeasurement.Id))]
    [MapperIgnoreTarget(nameof(BodyMeasurement.UserId))]
    [MapperIgnoreTarget(nameof(BodyMeasurement.User))]
    [MapperIgnoreTarget(nameof(BodyMeasurement.CreatedAtUtc))]
    public static partial BodyMeasurement ToEntity(MeasurementRequest request);
}
