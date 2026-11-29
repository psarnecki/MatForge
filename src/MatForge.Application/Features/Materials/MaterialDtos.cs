using System.ComponentModel.DataAnnotations;
using MatForge.Data.Enums;

namespace MatForge.Application.Features.Materials;

public record MaterialDto(int Id, string Title, string Url, MaterialSource Source, int? CategoryId, MaterialStatus Status, string? Notes);

// The source is detected from the URL, so the client never sends it
public class MaterialRequest
{
    [Required]
    [StringLength(200)]
    public string Title { get; init; } = string.Empty;

    [Required]
    [StringLength(500)]
    public string Url { get; init; } = string.Empty;

    public int? CategoryId { get; init; }

    public MaterialStatus Status { get; init; } = MaterialStatus.Saved;

    [StringLength(2000)]
    public string? Notes { get; init; }
}

// Status is nullable so that a missing value fails [Required] instead of becoming Saved
public class MaterialStatusRequest
{
    [Required]
    public MaterialStatus? Status { get; init; }
}

public class MaterialListQuery
{
    public MaterialStatus? Status { get; init; }
    public int? CategoryId { get; init; }
}
