using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;
using ProjectCore.Domain.Errors;
using ProjectCore.Domain.Exceptions;

namespace ProjectCore.Domain.ValueObjects.Role
{
    public sealed record RoleName
    {
        public string Value { get; }

        private RoleName() { Value = default!; }

        public RoleName(string value)
        {
            if (string.IsNullOrWhiteSpace(value))
                throw new DomainValidationException(ErrorCodes.Common.Required, "Tên vai trò");

            if (value.Length > 50)
                throw new DomainValidationException(ErrorCodes.Common.MaxLength, "Tên vai trò", 50);

            Value = value.Trim();
        }

        public override string ToString() => Value;
    }

}
