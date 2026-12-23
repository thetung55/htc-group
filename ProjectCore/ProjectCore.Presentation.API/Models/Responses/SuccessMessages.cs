namespace ProjectCore.Presentation.API.Models.Responses;

/// <summary>Vietnamese success messages, grouped by module (error messages live in Domain/Errors/ErrorCodes.*).</summary>
public static class SuccessMessages
{
    public const string Default = "Thành công.";

    public static class Auth
    {
        public const string LoggedIn = "Đăng nhập thành công.";
        public const string Refreshed = "Đã làm mới phiên đăng nhập.";
        public const string LoggedOut = "Đã đăng xuất.";
        public const string Registered = "Đăng ký tài khoản thành công.";
        public const string ProfileUpdated = "Đã cập nhật thông tin cá nhân.";
        public const string PasswordChanged = "Đã đổi mật khẩu. Các phiên đăng nhập khác đã bị đăng xuất.";
        public const string ResetEmailSent = "Nếu email đã được đăng ký, chúng tôi đã gửi hướng dẫn đặt lại mật khẩu. Vui lòng kiểm tra hộp thư.";
        public const string PasswordReset = "Đặt lại mật khẩu thành công. Vui lòng đăng nhập bằng mật khẩu mới.";
    }

    public static class User
    {
        public const string Created = "Đã tạo người dùng.";
        public const string Updated = "Đã cập nhật người dùng.";
        public const string Deleted = "Đã xóa người dùng.";
        public const string RolesUpdated = "Đã cập nhật vai trò. Quyền mới có hiệu lực khi người dùng làm mới phiên đăng nhập (tối đa 15 phút) hoặc đăng nhập lại.";
    }

    public static class Role
    {
        public const string Created = "Đã tạo vai trò.";
        public const string Updated = "Đã cập nhật vai trò.";
        public const string Deleted = "Đã xóa vai trò.";
        public const string PermissionsUpdated = "Đã cập nhật quyền của vai trò. Quyền mới có hiệu lực khi người dùng làm mới phiên đăng nhập (tối đa 15 phút) hoặc đăng nhập lại.";
    }

    public static class Permission
    {
        public const string Synced = "Đã quét và đồng bộ danh sách quyền.";
    }

    public static class Category
    {
        public const string Created = "Đã tạo danh mục.";
        public const string Updated = "Đã cập nhật danh mục.";
        public const string Deleted = "Đã xóa danh mục.";
    }

    public static class Product
    {
        public const string Created = "Đã tạo sản phẩm.";
        public const string Updated = "Đã cập nhật sản phẩm.";
        public const string Deleted = "Đã xóa sản phẩm.";
        public const string ShowOnHomeUpdated = "Đã cập nhật hiển thị trên trang chủ.";
    }

    public static class Post
    {
        public const string Created = "Đã tạo bài viết.";
        public const string Updated = "Đã cập nhật bài viết.";
        public const string Deleted = "Đã xóa bài viết.";
    }

    public static class Project
    {
        public const string Created = "Đã tạo dự án.";
        public const string Updated = "Đã cập nhật dự án.";
        public const string Deleted = "Đã xóa dự án.";
    }

    public static class ProjectType
    {
        public const string Created = "Đã tạo loại dự án.";
        public const string Updated = "Đã cập nhật loại dự án.";
        public const string Deleted = "Đã xóa loại dự án.";
    }

    public static class ProjectAreaRange
    {
        public const string Created = "Đã tạo khoảng diện tích.";
        public const string Updated = "Đã cập nhật khoảng diện tích.";
        public const string Deleted = "Đã xóa khoảng diện tích.";
    }

    public static class Media
    {
        public const string Uploaded = "Đã tải tệp lên.";
        public const string Updated = "Đã cập nhật tệp.";
        public const string Deleted = "Đã xóa tệp.";
    }

    public static class Download
    {
        public const string Created = "Đã tạo tài liệu.";
        public const string Updated = "Đã cập nhật tài liệu.";
        public const string Deleted = "Đã xóa tài liệu.";
    }

    public static class Banner
    {
        public const string Created = "Đã tạo banner.";
        public const string Updated = "Đã cập nhật banner.";
        public const string Deleted = "Đã xóa banner.";
    }

    public static class Video
    {
        public const string Created = "Đã tạo video.";
        public const string Updated = "Đã cập nhật video.";
        public const string Deleted = "Đã xóa video.";
    }

    public static class Partner
    {
        public const string Created = "Đã thêm đối tác.";
        public const string Updated = "Đã cập nhật đối tác.";
        public const string Deleted = "Đã xóa đối tác.";
    }

    public static class Testimonial
    {
        public const string Created = "Đã thêm nhận xét khách hàng.";
        public const string Updated = "Đã cập nhật nhận xét khách hàng.";
        public const string Deleted = "Đã xóa nhận xét khách hàng.";
    }

    public static class SiteAppearance
    {
        public const string Updated = "Đã lưu cấu hình giao diện.";
    }

    public static class SystemSettings
    {
        public const string Updated = "Đã lưu cấu hình hệ thống.";
    }

    public static class Facebook
    {
        public const string RetryQueued = "Đã đưa bài viết vào hàng đợi để thử lại.";
    }

    public static class Contact
    {
        public const string Submitted = "Cảm ơn bạn đã liên hệ. Chúng tôi sẽ phản hồi sớm nhất.";
        public const string StatusUpdated = "Đã cập nhật trạng thái tin nhắn.";
    }
}
