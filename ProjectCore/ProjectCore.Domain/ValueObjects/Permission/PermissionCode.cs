using ProjectCore.Domain.Errors;
using ProjectCore.Domain.Exceptions;
﻿namespace ProjectCore.Domain.ValueObjects.Permission
{
    public sealed record PermissionCode
    {
        public string Value { get; }

        private PermissionCode() { }

        public PermissionCode(string module, string action)
        {
            if (string.IsNullOrWhiteSpace(module))
                throw new DomainValidationException(ErrorCodes.Common.Required, "Module của quyền");

            if (string.IsNullOrWhiteSpace(action))
                throw new DomainValidationException(ErrorCodes.Common.Required, "Hành động của quyền");

            Value = $"{module.Trim()}.{action.Trim()}".ToUpper();
        }

        public PermissionCode(string value)
        {
            if (string.IsNullOrWhiteSpace(value))
                throw new DomainValidationException(ErrorCodes.Common.Required, "Mã quyền");

            Value = value.Trim().ToUpper();
        }

        public override string ToString() => Value;
    }
}
