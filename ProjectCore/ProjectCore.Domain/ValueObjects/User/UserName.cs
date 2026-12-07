using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;
using ProjectCore.Domain.Errors;
using ProjectCore.Domain.Exceptions;

namespace ProjectCore.Domain.ValueObjects.User
{
    public sealed record UserName
    {
        public string Value { get; }

        private UserName() { Value = default!; }

        public UserName(string value)
        {
            if (string.IsNullOrWhiteSpace(value))
                throw new DomainValidationException(ErrorCodes.Common.Required, "Tên đăng nhập");

            if (value.Length < 3 || value.Length > 50)
                throw new DomainValidationException(ErrorCodes.Common.LengthBetween, "Tên đăng nhập", 3, 50);

            Value = value.Trim();
        }

        public override string ToString() => Value;
    }

}
