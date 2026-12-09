using System.ComponentModel.DataAnnotations;
using System.Text;

namespace ProjectCore.Presentation.API.Validation;

internal sealed class PasswordLengthAttribute : StringLengthAttribute
{
    public PasswordLengthAttribute() : base(72) => MinimumLength = 8;

    public override bool IsValid(object? value)
        => base.IsValid(value) && (value is not string password || Encoding.UTF8.GetByteCount(password) <= MaximumLength);
}
