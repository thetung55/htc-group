"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Briefcase, Download, ExternalLink, FileText, FolderTree, Handshake, Images, Layers, LayoutDashboard, LogOut, Mail,
  MessageSquareQuote, Package, Palette, Ruler, Shield, SlidersHorizontal, UserCog, Users, Video, type LucideIcon,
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
      { href: "/admin/projects/area-ranges/", label: "Khoảng diện tích", icon: Ruler, perm: P.projectAreaRanges.list },
      { href: "/admin/posts/", label: "Bài viết", icon: FileText, perm: P.posts.list },
      { href: "/admin/products/", label: "Sản phẩm", icon: Package, perm: P.products.list },
      { href: "/admin/categories/", label: "Danh mục", icon: FolderTree,
        perm: [P.productCategories.list, P.postCategories.list, P.downloadCategories.list] },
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
    ],
  },
];

export function Sidebar() {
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
    router.push("/login/");
  };

  return (
    <aside className="sticky top-0 flex h-screen w-60 shrink-0 flex-col border-r border-rim bg-void">
      <div className="border-b border-rim px-6 pb-5 pt-7">
        <div className="mb-1 flex items-center gap-2.5">
          <div className="flex h-7 w-7 shrink-0 items-center justify-center border border-gold-dim bg-gold-ghost">
            <span className="text-xs font-bold text-gold" style={{ fontFamily: "var(--font-jetbrains)", lineHeight: 1 }}>HTC</span>
          </div>
          <span className="text-lg leading-none text-chalk" style={{ fontFamily: "var(--font-cormorant)", fontWeight: 600 }}>
            HTC Group
          </span>
        </div>
        <p className="mt-1 pl-9 text-[10px] uppercase tracking-[0.2em] text-dim">Trang quản trị</p>
      </div>

      <nav className="flex-1 overflow-y-auto px-3 py-3" aria-label="Menu quản trị">
        {groups.map((g) => {
          const items = g.items.filter(allowed);
          if (items.length === 0) return null;
          return (
            <div key={g.title} className="mb-3">
              <p className="mb-1.5 mt-2 px-3 text-[9px] uppercase tracking-[0.2em] text-dim">{g.title}</p>
              <ul className="space-y-0.5">
                {items.map((item) => {
                  const isActive = item.href === "/admin/"
                    ? pathname === "/admin" || pathname === "/admin/"
                    : item.href === "/admin/projects/"
                      ? pathname.startsWith("/admin/projects")
                        && !pathname.startsWith("/admin/projects/types")
                        && !pathname.startsWith("/admin/projects/area-ranges")
                      : pathname.startsWith(item.href.replace(/\/$/, ""));
                  return (
                    <li key={item.href}>
                      <Link
                        href={item.href}
                        aria-current={isActive ? "page" : undefined}
                        className={`group relative flex items-center gap-3 px-3 py-2 transition-all duration-150 ${
                          isActive ? "bg-surface-hi text-chalk" : "text-dim hover:bg-surface hover:text-mist"
                        }`}
                      >
                        {isActive && <span className="absolute left-0 top-1/2 h-5 w-0.5 -translate-y-1/2 bg-gold" />}
                        <item.icon className={`h-4 w-4 shrink-0 transition-colors ${isActive ? "text-gold" : "text-ash group-hover:text-dim"}`} />
                        <span className="text-xs font-medium tracking-wide">{item.label}</span>
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </div>
          );
        })}
      </nav>

      <div className="border-t border-rim px-3 py-3">
        <a href="/" target="_blank" rel="noopener"
          className="group mb-1 flex w-full items-center gap-3 px-3 py-2 text-dim transition-colors hover:bg-surface hover:text-chalk">
          <ExternalLink className="h-4 w-4 text-ash group-hover:text-dim" />
          <span className="text-xs tracking-wide">Xem trang web</span>
        </a>
        <Link href="/admin/profile/" title="Tài khoản của tôi"
          aria-current={pathname.startsWith("/admin/profile") ? "page" : undefined}
          className={`mb-1 flex items-center gap-2.5 px-3 py-2 transition-colors hover:bg-surface ${
            pathname.startsWith("/admin/profile") ? "bg-surface-hi" : ""
          }`}>
          <div className="flex h-7 w-7 shrink-0 items-center justify-center border border-gold-dim bg-gold-ghost">
            <span className="text-xs font-semibold text-gold" style={{ fontFamily: "var(--font-jetbrains)" }}>
              {user?.userName?.[0]?.toUpperCase() ?? "?"}
            </span>
          </div>
          <div className="min-w-0 flex-1">
            <p className="truncate text-xs font-medium text-chalk">{user?.userName ?? "—"}</p>
            <p className="mt-0.5 truncate text-[10px] text-dim">{user?.email ?? "—"}</p>
          </div>
          <UserCog className="h-4 w-4 shrink-0 text-ash" />
        </Link>
        <button onClick={handleLogout}
          className="group flex w-full items-center gap-3 px-3 py-2 text-dim transition-colors duration-150 hover:bg-surface hover:text-chalk">
          <LogOut className="h-4 w-4 text-ash group-hover:text-dim" />
          <span className="text-xs tracking-wide">Đăng xuất</span>
        </button>
      </div>
    </aside>
  );
}
