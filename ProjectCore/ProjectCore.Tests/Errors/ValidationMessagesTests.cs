using System.ComponentModel.DataAnnotations;
using System.Reflection;
using Microsoft.AspNetCore.Mvc.ModelBinding;
using Microsoft.AspNetCore.Mvc.ModelBinding.Metadata;
using ProjectCore.Application.UseCases.Content.Products;
using ProjectCore.Presentation.API.Models.Requests;
using ProjectCore.Presentation.API.Models.Responses;
using ProjectCore.Presentation.API.Validation;

namespace ProjectCore.Tests.Errors;

public sealed class ValidationMessagesTests
{
    [Fact]
    public void Create_user_errors_are_per_field_with_codes_and_Vietnamese_names()
    {
        var response = Validate(new CreateUserRequest { UserName = "ab", Email = "x", Password = "1" });

        Assert.False(response.Success);
        Assert.Equal(1001, response.ErrorCode);
        AssertError(response, "userName", 1005, "Tên đăng nhập phải từ 3 đến 50 ký tự.");
        AssertError(response, "email", 1007, "Email không phải địa chỉ email hợp lệ.");
        AssertError(response, "password", 1004, "Mật khẩu tối thiểu 6 ký tự.");
        Assert.Equal("Dữ liệu không hợp lệ.", response.Message);
    }

    [Fact]
    public void Required_field_uses_code_1002()
    {
        var response = Validate(new LoginRequest { UserNameOrEmail = "", Password = "x" });
        var error = Assert.Single(response.Errors);
        Assert.Equal(new ApiError("userNameOrEmail", 1002, "Tên đăng nhập hoặc email là bắt buộc."), error);
        // A single error is also the top-level message.
        Assert.Equal(error.Message, response.Message);
    }

    [Fact]
    public void Open_ended_range_uses_min_value_and_bounded_range_uses_out_of_range()
    {
        var response = Validate(new GetUsersRequest { Page = 0, PageSize = 500 });
        AssertError(response, "page", 1013, "Trang phải lớn hơn hoặc bằng 1.");
        AssertError(response, "pageSize", 1008, "Số mục mỗi trang phải nằm trong khoảng 1 đến 100.");
    }

    [Fact]
    public void Min_length_on_a_list_counts_items()
    {
        var response = Validate(new SetUserRolesRequest { RoleIds = [] });
        AssertError(response, "roleIds", 1010, "Danh sách vai trò phải có ít nhất 1 mục.");
    }

    [Fact]
    public void Max_length_message_has_the_limit()
    {
        var response = Validate(new ProductInput { Name = new string('a', 256) });
        AssertError(response, "name", 1003, "Tên sản phẩm tối đa 255 ký tự.");
    }

    [Theory]
    [InlineData(24, true)]
    [InlineData(25, false)]
    public void Auth_passwords_respect_the_72_byte_UTF8_limit(int count, bool valid)
    {
        var password = new string('ắ', count);
        var register = Validate(new RegisterRequest { UserName = "alice", Email = "a@example.com", Password = password });
        var change = Validate(new ChangePasswordRequest { CurrentPassword = "old-password", NewPassword = password });
        var reset = Validate(new ResetPasswordRequest { Token = "reset-token", NewPassword = password });

        Assert.Equal(valid, register.Errors.Count == 0);
        Assert.Equal(valid, change.Errors.Count == 0);
        Assert.Equal(valid, reset.Errors.Count == 0);
        if (!valid)
        {
            AssertError(register, "password", 1005, "Mật khẩu phải có ít nhất 8 ký tự và tối đa 72 byte UTF-8.");
            AssertError(change, "newPassword", 1005, "Mật khẩu mới phải có ít nhất 8 ký tự và tối đa 72 byte UTF-8.");
            AssertError(reset, "newPassword", 1005, "Mật khẩu mới phải có ít nhất 8 ký tự và tối đa 72 byte UTF-8.");
        }
    }

    [Fact]
    public void Malformed_json_gives_a_single_1011_error()
    {
        var state = new ModelStateDictionary();
        state.AddModelError("$.sortOrder", "The JSON value could not be converted to System.Int32.");
        state.AddModelError("request", ValidationMessages.Encode(Domain.Errors.ErrorCodes.Common.Required, "request là bắt buộc."));

        var response = ValidationMessages.ToResponse(state);

        Assert.Equal(1011, response.ErrorCode);
        Assert.Equal(new ApiError("sortOrder", 1011, "Dữ liệu gửi lên không đúng định dạng."), Assert.Single(response.Errors));
    }

    [Fact]
    public void Nested_keys_are_camel_cased()
    {
        var state = new ModelStateDictionary();
        state.AddModelError("Input.Specs[0].Value", ValidationMessages.Encode(Domain.Errors.ErrorCodes.Common.Required, "Giá trị thông số là bắt buộc."));
        Assert.Equal("input.specs[0].value", Assert.Single(ValidationMessages.ToResponse(state).Errors).Field);
    }

    /// <summary>CLAUDE.md rule: every request-model property has a Vietnamese [Display] name (used in error messages).</summary>
    [Fact]
    public void Every_request_property_has_a_display_name()
    {
        var requestTypes = typeof(CreateUserRequest).Assembly.GetTypes()
            .Where(t => t.Namespace == typeof(CreateUserRequest).Namespace && t is { IsClass: true, IsAbstract: false } && !t.IsNested)
            .Concat(typeof(ProductInput).Assembly.GetTypes().Where(t => t.Name.EndsWith("Input", StringComparison.Ordinal) && t.IsClass))
            .ToList();
        Assert.NotEmpty(requestTypes);

        var missing = requestTypes
            .SelectMany(t => t.GetProperties(BindingFlags.Public | BindingFlags.Instance).Select(p => (t, p)))
            .Where(x => x.p.GetCustomAttribute<DisplayAttribute>()?.GetName() is null)
            .Select(x => $"{x.t.Name}.{x.p.Name}")
            .ToList();
        Assert.True(missing.Count == 0, "Missing [Display(Name = ...)]: " + string.Join(", ", missing));
    }

    private static void AssertError(ApiResponse response, string field, int code, string message)
        => Assert.Contains(new ApiError(field, code, message), response.Errors);

    /// <summary>Runs the DataAnnotations of <paramref name="model"/> through the same metadata provider as MVC.</summary>
    private static ApiResponse Validate(object model)
    {
        var provider = new VietnameseValidationMetadataProvider();
        var state = new ModelStateDictionary();
        foreach (var property in model.GetType().GetProperties(BindingFlags.Public | BindingFlags.Instance))
        {
            var attributes = ModelAttributes.GetAttributesForProperty(model.GetType(), property, property.PropertyType);
            var context = new ValidationMetadataProviderContext(
                ModelMetadataIdentity.ForProperty(property, property.PropertyType, model.GetType()), attributes);
            foreach (var attribute in attributes.Attributes.OfType<ValidationAttribute>())
                context.ValidationMetadata.ValidatorMetadata.Add(attribute);
            provider.CreateValidationMetadata(context);

            var display = property.GetCustomAttribute<DisplayAttribute>()?.GetName() ?? property.Name;
            var value = property.GetValue(model);
            foreach (var attribute in context.ValidationMetadata.ValidatorMetadata.OfType<ValidationAttribute>())
                if (!attribute.IsValid(value))
                    state.AddModelError(property.Name, attribute.FormatErrorMessage(display));
        }
        return ValidationMessages.ToResponse(state);
    }
}
