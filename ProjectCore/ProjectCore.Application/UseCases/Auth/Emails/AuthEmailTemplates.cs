using System.Net;
using ProjectCore.Application.Interfaces;

namespace ProjectCore.Application.UseCases.Auth.Emails;

/// <summary>Vietnamese email bodies of the account flows. Edit here to change the wording or layout.</summary>
public static class AuthEmailTemplates
{
    public static EmailMessage PasswordReset(string to, string? displayName, string appName, string resetLink, TimeSpan lifetime)
    {
        var name = WebUtility.HtmlEncode(string.IsNullOrWhiteSpace(displayName) ? to : displayName);
        var app = WebUtility.HtmlEncode(appName);
        var link = WebUtility.HtmlEncode(resetLink);
        var minutes = (int)Math.Round(lifetime.TotalMinutes);

        var html = $"""
            <div style="font-family:Arial,Helvetica,sans-serif;font-size:14px;color:#222;max-width:560px">
              <p>Xin chào {name},</p>
              <p>Chúng tôi nhận được yêu cầu đặt lại mật khẩu cho tài khoản của bạn tại <strong>{app}</strong>.</p>
              <p style="margin:24px 0">
                <a href="{link}" style="background:#1565c0;color:#fff;padding:10px 18px;border-radius:4px;text-decoration:none">Đặt lại mật khẩu</a>
              </p>
              <p>Liên kết có hiệu lực trong {minutes} phút và chỉ dùng được một lần.</p>
              <p>Nếu nút không hoạt động, hãy mở liên kết sau:<br><a href="{link}">{link}</a></p>
              <p>Nếu bạn không yêu cầu, hãy bỏ qua email này; mật khẩu của bạn sẽ không thay đổi.</p>
              <p>— {app}</p>
            </div>
            """;

        var text = $"""
            Xin chào {(string.IsNullOrWhiteSpace(displayName) ? to : displayName)},

            Chúng tôi nhận được yêu cầu đặt lại mật khẩu cho tài khoản của bạn tại {appName}.
            Mở liên kết sau để đặt mật khẩu mới (hiệu lực {minutes} phút, dùng một lần):
            {resetLink}

            Nếu bạn không yêu cầu, hãy bỏ qua email này.
            """;

        return new EmailMessage(to, $"[{appName}] Đặt lại mật khẩu", html, text, displayName);
    }

    public static EmailMessage PasswordChanged(string to, string? displayName, string appName, DateTime changedAtUtc)
    {
        var name = WebUtility.HtmlEncode(string.IsNullOrWhiteSpace(displayName) ? to : displayName);
        var app = WebUtility.HtmlEncode(appName);
        var when = changedAtUtc.ToString("yyyy-MM-dd HH:mm") + " UTC";

        var html = $"""
            <div style="font-family:Arial,Helvetica,sans-serif;font-size:14px;color:#222;max-width:560px">
              <p>Xin chào {name},</p>
              <p>Mật khẩu tài khoản <strong>{app}</strong> của bạn vừa được thay đổi lúc {when}. Mọi phiên đăng nhập khác đã bị đăng xuất.</p>
              <p>Nếu không phải bạn thực hiện, hãy dùng chức năng "Quên mật khẩu" ngay và liên hệ quản trị viên.</p>
              <p>— {app}</p>
            </div>
            """;

        return new EmailMessage(to, $"[{appName}] Mật khẩu đã được thay đổi", html,
            $"Mật khẩu tài khoản {appName} của bạn vừa được thay đổi lúc {when}. Nếu không phải bạn, hãy đặt lại mật khẩu ngay.",
            displayName);
    }
}
