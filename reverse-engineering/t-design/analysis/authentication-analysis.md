# Authentication Analysis — t-design.vn

| Mục | Kết quả | Status | Evidence |
|---|---|---|---|
| Đăng nhập khách hàng (public) | Không có link/form đăng nhập trên giao diện public; trang WooCommerce "Tài khoản" tồn tại nhưng rỗng | OBSERVED | EV-0118 |
| Đăng nhập quản trị | `/wp-login.php` (WordPress chuẩn) → `/wp-admin/` | VERIFIED | EV-0401 |
| Phương thức | Username/email + mật khẩu (form WP chuẩn); MFA/CAPTCHA: không thấy khi người dùng đăng nhập | OBSERVED | — |
| Cách khảo sát | Người dùng tự đăng nhập trong cửa sổ trình duyệt do script mở; phiên lưu tạm ở `scripts/.auth/` (git-ignore), **đã xóa** sau khảo sát. Claude không nhập mật khẩu | — | — |
| Vai trò thực tế | 2 tài khoản, cả 2 là "Quản lý" (Administrator). Không có tài khoản Biên tập viên/Tác giả | VERIFIED | EV-0416 |
| Vai trò sẵn có | Quản lý, Biên tập viên, Tác giả, Cộng tác viên, Thành viên đăng ký, Shop manager, Customer | VERIFIED | EV-0416 |
| Phân quyền theo vai trò khác | Chỉ có 1 vai trò được dùng nên không kiểm chứng được quyền của vai trò khác | NOT_ACCESSIBLE | — |
| Logout / hết hạn phiên | Không thực hiện (logout bị chặn theo quy tắc an toàn) | NOT_APPLICABLE | — |
| Rủi ro | Username quản trị công khai qua sitemap users và trang tác giả (Q-010); mật khẩu đã được gửi qua chat → cần đổi | OBSERVED | EV-0003 |
