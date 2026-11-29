using MatForge.Application.Features.Materials;
using Microsoft.AspNetCore.Mvc;

namespace MatForge.Api.Controllers;

[ApiController]
[Route("api/materials")]
public class MaterialsController(IMaterialService materialService) : ControllerBase
{
    [HttpGet]
    public Task<List<MaterialDto>> GetAll([FromQuery] MaterialListQuery query, CancellationToken cancellationToken) =>
        materialService.GetAllAsync(query, cancellationToken);

    [HttpPost]
    public async Task<ActionResult<MaterialDto>> Create(MaterialRequest request, CancellationToken cancellationToken)
    {
        var material = await materialService.CreateAsync(request, cancellationToken);
        return Created($"/api/materials/{material.Id}", material);
    }

    [HttpPut("{id:int}")]
    public Task<MaterialDto> Update(int id, MaterialRequest request, CancellationToken cancellationToken) =>
        materialService.UpdateAsync(id, request, cancellationToken);

    [HttpPatch("{id:int}/status")]
    public Task<MaterialDto> UpdateStatus(int id, MaterialStatusRequest request, CancellationToken cancellationToken) =>
        materialService.UpdateStatusAsync(id, request, cancellationToken);

    [HttpDelete("{id:int}")]
    public async Task<IActionResult> Delete(int id, CancellationToken cancellationToken)
    {
        await materialService.DeleteAsync(id, cancellationToken);
        return NoContent();
    }
}
