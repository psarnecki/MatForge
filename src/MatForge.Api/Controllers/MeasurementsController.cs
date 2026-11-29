using MatForge.Application.Features.Measurements;
using Microsoft.AspNetCore.Mvc;

namespace MatForge.Api.Controllers;

[ApiController]
[Route("api/measurements")]
public class MeasurementsController(IMeasurementService measurementService) : ControllerBase
{
    [HttpGet]
    public Task<List<MeasurementDto>> GetAll([FromQuery] MeasurementListQuery query, CancellationToken cancellationToken) =>
        measurementService.GetAllAsync(query, cancellationToken);

    [HttpPost]
    public async Task<ActionResult<MeasurementDto>> Create(MeasurementRequest request, CancellationToken cancellationToken)
    {
        var measurement = await measurementService.CreateAsync(request, cancellationToken);
        return Created($"/api/measurements/{measurement.Id}", measurement);
    }

    [HttpPut("{id:int}")]
    public Task<MeasurementDto> Update(int id, MeasurementRequest request, CancellationToken cancellationToken) =>
        measurementService.UpdateAsync(id, request, cancellationToken);

    [HttpDelete("{id:int}")]
    public async Task<IActionResult> Delete(int id, CancellationToken cancellationToken)
    {
        await measurementService.DeleteAsync(id, cancellationToken);
        return NoContent();
    }
}
