using System.ComponentModel.DataAnnotations;

namespace ProjectCore.Presentation.API.Models.Requests;

public sealed class UpdateSystemSettingsRequest
{
    /// <summary>Nullable so that a missing value is rejected instead of silently turning the option off.</summary>
    [Display(Name = "Tự động phát hành bài từ Facebook")]
    [Required]
    public bool? FacebookAutoPublish { get; set; }
}
