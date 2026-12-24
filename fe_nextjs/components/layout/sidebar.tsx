"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Briefcase, Download, ExternalLink, FileText, FolderTree, Handshake, History, Images, Layers, LayoutDashboard, LogOut, Mail,
  MessageSquareQuote, Palette, Settings, Shield, SlidersHorizontal, UserCog, Users, Video, X, type LucideIcon,
} from "lucide-react";
import { useAuthStore } from "@/stores/auth-store";
import { authService } from "@/services/auth.service";
import { P, useCan } from "@/lib/permissions";
import { clearAuthCookie } from "@/lib/auth-cookie";

interface NavItem { href: string; label: string; icon: LucideIcon; perm?: string | string[] }

/** Menu groups; an item shows when the user has (any of) its permission(s). */
const groups: { title: string; items: NavItem[] }[] = [
  { title: "Tổng quan", items: [{ href: "/admin/", label: "Bảng điều khiển", icon: LayoutDashboard }] },
  {
    title: "Nội dung",
    items: [
      { href: "/admin/projects/", label: "Dự án", icon: Briefcase, perm: P.projects.list },
      { href: "/admin/projects/types/", label: "Loại dự án", icon: Layers, perm: P.projectTypes.list },
      { href: "/admin/posts/", label: "Bài viết", icon: FileText, perm: [P.posts.list, P.facebookImports.list] },
      {
        href: "/admin/categories/", label: "Danh mục", icon: FolderTree,
        perm: [P.postCategories.list, P.downloadCategories.list],
      },
      { href: "/admin/downloads/", label: "Tài liệu tải về", icon: Download, perm: P.downloads.list },
      { href: "/admin/media/", label: "Thư viện media", icon: Images, perm: P.media.list },
    ],
  },
  {
    title: "Trang chủ",
    items: [
      { href: "/admin/banners/", label: "Banner", icon: SlidersHorizontal, perm: P.banners.list },
      { href: "/admin/videos/", label: "Video", icon: Video, perm: P.videos.list },
      { href: "/admin/partners/", label: "Đối tác", icon: Handshake, perm: P.partners.list },
      { href: "/admin/testimonials/", label: "Nhận xét khách hàng", icon: MessageSquareQuote, perm: P.testimonials.list },
      { href: "/admin/appearance/", label: "Giao diện", icon: Palette, perm: P.siteAppearance.get },
    ],
  },
  { title: "Khách hàng", items: [{ href: "/admin/contacts/", label: "Tin nhắn liên hệ", icon: Mail, perm: P.contacts.list }] },
  {
    title: "Hệ thống",
    items: [
      { href: "/admin/users/", label: "Người dùng", icon: Users, perm: P.users.list },
      { href: "/admin/roles/", label: "Vai trò", icon: Shield, perm: P.roles.list },
      { href: "/admin/audit-logs/", label: "Nhật ký hoạt động", icon: History, perm: P.auditLogs.list },
      { href: "/admin/settings/", label: "Cấu hình hệ thống", icon: Settings, perm: P.systemSettings.get },
    ],
  },
];

export function Sidebar({
  mobileOpen = false,
  onClose,
}: {
  mobileOpen?: boolean;
  onClose?: () => void;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const can = useCan();
  const { user, logout } = useAuthStore();

  const allowed = (item: NavItem) =>
    !item.perm || (Array.isArray(item.perm) ? item.perm.some(can) : can(item.perm));

  const handleLogout = async () => {
    try {
      await authService.logout();
    } catch {
      // token may already be invalid; log out locally anyway
    }
    await useAuthStore.persist.rehydrate();
    const currentUser = useAuthStore.getState().user;
    if (currentUser && currentUser.id !== user?.id) return;

    logout();
    clearAuthCookie();
    onClose?.();
    router.push("/login/");
  };

  return (
    <>
      {mobileOpen && (
        <div
          aria-hidden="true"
          onClick={onClose}
          className="fixed inset-0 z-40 bg-black/70 backdrop-blur-xs lg:hidden"
        />
      )}

      <aside
        className={`fixed inset-y-0 left-0 z-50 flex h-screen w-64 shrink-0 flex-col border-r border-rim bg-surface/95 backdrop-blur-md transition-transform duration-200 ease-out lg:sticky lg:top-0 lg:z-20 lg:translate-x-0 ${
          mobileOpen ? "translate-x-0 shadow-2xl" : "-translate-x-full"
        }`}
      >
        {/* Brand header */}
        <div className="flex items-center justify-between border-b border-rim px-5 py-5">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-gold/40 bg-gold-ghost shadow-[0_0_16px_-4px_rgba(0,205,255,0.45)]">
              <span className="font-mono text-xs font-bold tracking-wider text-gold">RB</span>
            </div>
            <div className="min-w-0">
              <span className="block truncate text-[15px] font-bold tracking-tight text-chalk">
                Raven Black
              </span>
              <p className="text-[11px] font-medium text-dim">Trang quản trị</p>
            </div>
          </div>

          {onClose && (
            <button
              type="button"
              onClick={onClose}
              aria-label="Đóng menu"
              className="flex h-8 w-8 items-center justify-center rounded-lg border border-rim text-mist hover:border-rim-hi hover:text-chalk lg:hidden"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>

        {/* Navigation groups */}
        <nav className="flex-1 overflow-y-auto px-3 py-4" aria-label="Menu quản trị">
          {groups.map((g) => {
            const items = g.items.filter(allowed);
            if (items.length === 0) return null;
            return (
              <div key={g.title} className="mb-5 last:mb-2">
                <p className="mb-2 px-3 text-[10px] font-semibold uppercase tracking-[0.14em] text-dim">
                  {g.title}
                </p>
                <ul className="space-y-1">
                  {items.map((item) => {
                    const isPosts = item.href === "/admin/posts/";
                    const href = isPosts && !can(P.posts.list) ? "/admin/facebook-posts/" : item.href;
                    const isActive = item.href === "/admin/"
                      ? pathname === "/admin" || pathname === "/admin/"
                      : isPosts
                        ? /^\/admin\/(posts|facebook-posts)(\/|$)/.test(pathname)
                      : item.href === "/admin/projects/"
                        ? pathname.startsWith("/admin/projects")
                          && !pathname.startsWith("/admin/projects/types")
                          && !pathname.startsWith("/admin/projects/area-ranges")
                        : pathname.startsWith(item.href.replace(/\/$/, ""));
                    return (
                      <li key={item.href}>
                        <Link
                          href={href}
                          onClick={onClose}
                          aria-current={isActive ? "page" : undefined}
                          className={`group relative flex items-center gap-3 rounded-lg px-3 py-2 text-[13px] font-medium transition-all duration-150 ${
                            isActive
                              ? "bg-gold/12 text-chalk ring-1 ring-gold/30"
                              : "text-mist hover:bg-surface-hi hover:text-chalk"
                          }`}
                        >
                          {isActive && (
                            <span
                              aria-hidden="true"
                              className="absolute left-0 top-1/2 h-5 w-1 -translate-y-1/2 rounded-r-full bg-gold shadow-[0_0_10px_var(--gold)]"
                            />
                          )}
                          <item.icon
                            className={`h-4 w-4 shrink-0 transition-colors ${
                              isActive ? "text-gold" : "text-dim group-hover:text-mist"
                            }`}
                          />
                          <span className="truncate">{item.label}</span>
                        </Link>
                      </li>
                    );
                  })}
                </ul>
              </div>
            );
          })}
        </nav>

        {/* Bottom utilities & profile */}
        <div className="space-y-1 border-t border-rim bg-void/50 p-3">
          <a
            href="/"
            target="_blank"
            rel="noopener"
            className="group flex w-full items-center gap-3 rounded-lg px-3 py-2 text-[13px] font-medium text-mist transition-colors hover:bg-surface-hi hover:text-chalk"
          >
            <ExternalLink className="h-4 w-4 text-dim transition-colors group-hover:text-gold" />
            <span>Xem trang web</span>
          </a>

          <Link
            href="/admin/profile/"
            onClick={onClose}
            title="Tài khoản của tôi"
            aria-current={pathname.startsWith("/admin/profile") ? "page" : undefined}
            className={`flex items-center gap-2.5 rounded-lg border px-2.5 py-2 transition-colors ${
              pathname.startsWith("/admin/profile")
                ? "border-gold/35 bg-gold/10"
                : "border-transparent hover:border-rim hover:bg-surface-hi"
            }`}
          >
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-gold/35 bg-gold-ghost">
              <span className="font-mono text-xs font-bold text-gold">
                {user?.userName?.[0]?.toUpperCase() ?? "?"}
              </span>
            </div>
            <div className="min-w-0 flex-1">
              <p className="truncate text-xs font-semibold text-chalk">{user?.userName ?? "—"}</p>
              <p className="truncate text-[11px] text-dim">{user?.email ?? "—"}</p>
            </div>
            <UserCog className="h-4 w-4 shrink-0 text-dim" />
          </Link>

          <button
            type="button"
            onClick={handleLogout}
            className="group flex w-full cursor-pointer items-center gap-3 rounded-lg px-3 py-2 text-[13px] font-medium text-mist transition-colors hover:bg-danger-dim/70 hover:text-danger"
          >
            <LogOut className="h-4 w-4 text-dim transition-colors group-hover:text-danger" />
            <span>Đăng xuất</span>
          </button>
        </div>
      </aside>
    </>
  );
}
