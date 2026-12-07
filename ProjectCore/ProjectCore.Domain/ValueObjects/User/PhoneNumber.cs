using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Text.RegularExpressions;
using System.Threading.Tasks;
using ProjectCore.Domain.Errors;
using ProjectCore.Domain.Exceptions;

namespace ProjectCore.Domain.ValueObjects.User
{
    public sealed record PhoneNumber
    {
        public string Value { get; }

        private PhoneNumber() { Value = default!; }

        private static readonly Regex PhoneRegex =
            new(@"^(0|\+84)[0-9]{9}$");

        public PhoneNumber(string value)
        {
            if (string.IsNullOrWhiteSpace(value))
                throw new DomainValidationException(ErrorCodes.Common.Required, "Số điện thoại");

            if (!PhoneRegex.IsMatch(value))
                throw new DomainValidationException(ErrorCodes.Common.InvalidFormat, "Số điện thoại");

            Value = value;
        }

        public override string ToString() => Value;
    }

}
