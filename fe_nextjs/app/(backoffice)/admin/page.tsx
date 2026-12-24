"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowRight, Briefcase, Download, FileText, FolderTree, Handshake, Images, Layers, Mail, MessageSquareQuote, Palette, Settings, Shield, SlidersHorizontal, Users, Video, type LucideIcon } from "lucide-react";
import { useAuthStore } from "@/stores/auth-store";
import { Header } from "@/components/layout/header";
import { P, useCan } from "@/lib/permissions";
import { contactAdmin, downloadAdmin, facebookImportAdmin, mediaAdmin, postAdmin, projectAdmin } from "@/services/content-admin.service";

interface Card {
  key: string;
  title: string;
  description: string;
  icon: LucideIcon;
  href: string;
  perm: string | string[];
  count?: () => Promise<number>;
  countLabel?: string;
}

const total = async (p: Promise<{ success: boolean; data: { totalCount: number } }>) => {
  const r = await p;
  return r.success ? r.data.totalCount : 0;
};

const cards: Card[] = [
  { key: "projects", title: "Dự án", description: "Dự án thi công, thiết kế, phân loại công trình và diện tích.",
    icon: Briefcase, href: "/admin/projects/", perm: P.projects.list, count: () => total(projectAdmin.list({ pageSize: 1 })), countLabel: "dự án" },
  { key: "projectTypes", title: "Loại dự án", description: "Cấu hình loại công trình và khoảng diện tích hiển thị trong bộ lọc Dự án.",
    icon: Layers, href: "/admin/projects/types/", perm: P.projectTypes.list },
  { key: "posts", title: "Bài viết", description: "Tin tức, chính sách, bài viết biên tập và bài đăng từ Facebook.",
    icon: FileText, href: "/admin/posts/", perm: P.posts.list, count: () => total(postAdmin.list({ pageSize: 1 })), countLabel: "bài viết" },
  { key: "facebookPosts", title: "Bài viết", description: "Quản lý bài đăng từ Facebook được tạo thành tin tức.",
    icon: FileText, href: "/admin/facebook-posts/", perm: P.facebookImports.list, count: () => total(facebookImportAdmin.list({ onlyErrors: true, pageSize: 1 })), countLabel: "bài lỗi" },
  { key: "categories", title: "Danh mục", description: "Danh mục bài viết và tài liệu tải về.",
    icon: FolderTree, href: "/admin/categories/", perm: [P.postCategories.list, P.downloadCategories.list] },
  { key: "downloads", title: "Tài liệu tải về", description: "Catalogue, bảng giá, phần mềm cho trang Download.",
    icon: Download, href: "/admin/downloads/", perm: P.downloads.list, count: () => total(downloadAdmin.list({ pageSize: 1 })), countLabel: "tài liệu" },
  { key: "media", title: "Thư viện media", description: "Ảnh, video và tệp đã tải lên.",
    icon: Images, href: "/admin/media/", perm: P.media.list, count: () => total(mediaAdmin.list({ pageSize: 1 })), countLabel: "tệp" },
  { key: "banners", title: "Banner", description: "Ảnh trình chiếu đầu trang chủ.", icon: SlidersHorizontal, href: "/admin/banners/", perm: P.banners.list },
  { key: "videos", title: "Video", description: "Video giới thiệu trên trang chủ.", icon: Video, href: "/admin/videos/", perm: P.videos.list },
  { key: "partners", title: "Đối tác", description: "Logo và liên kết các đối tác hiển thị trên trang chủ.", icon: Handshake, href: "/admin/partners/", perm: P.partners.list },
  { key: "testimonials", title: "Nhận xét khách hàng", description: "Đánh giá của khách hàng cho mục Khách hàng nói về chúng tôi.", icon: MessageSquareQuote, href: "/admin/testimonials/", perm: P.testimonials.list },
  { key: "appearance", title: "Giao diện", description: "Cấu hình logo, font tiếng Việt và màu sắc Sáng / Tối.", icon: Palette, href: "/admin/appearance/", perm: P.siteAppearance.get },
  { key: "contacts", title: "Tin nhắn liên hệ", description: "Tin nhắn khách hàng gửi từ trang Liên hệ.",
    icon: Mail, href: "/admin/contacts/", perm: P.contacts.list, count: () => total(contactAdmin.list({ messageStatus: "New", pageSize: 1 })), countLabel: "tin mới" },
  { key: "users", title: "Người dùng", description: "Tài khoản quản trị và vai trò của từng người.", icon: Users, href: "/admin/users/", perm: P.users.list },
  { key: "roles", title: "Vai trò", description: "Danh sách vai trò trong hệ thống.", icon: Shield, href: "/admin/roles/", perm: P.roles.list },
  { key: "settings", title: "Cấu hình hệ thống", description: "Bật/tắt tự động phát hành tin tức tạo từ bài đăng Facebook.", icon: Settings, href: "/admin/settings/", perm: P.systemSettings.get },
];

export default function DashboardPage() {
  const user = useAuthStore((s) => s.user);
  const can = useCan();
  const visible = cards.filter((c) => (c.key !== "facebookPosts" || !can(P.posts.list))
    && (Array.isArray(c.perm) ? c.perm.some(can) : can(c.perm)));
  const [counts, setCounts] = useState<Record<string, number>>({});
  const keys = visible.map((c) => c.key).join(",");

  useEffect(() => {
    let alive = true;
    for (const c of cards.filter((x) => keys.split(",").includes(x.key) && x.count)) {
      c.count!()
        .then((n) => alive && setCounts((s) => ({ ...s, [c.key]: n })))
        .catch(() => { /* card simply shows no number */ });
    }
    return () => { alive = false; };
  }, [keys]);

  const hour = new Date().getHours();
  const greeting = hour < 11 ? "Chào buổi sáng" : hour < 14 ? "Chào buổi trưa" : hour < 18 ? "Chào buổi chiều" : "Chào buổi tối";

  return (
    <div className="animate-fade-in">
      <Header subtitle="Tổng quan" title={`${greeting}, ${user?.userName ?? ""}`} />

      {visible.length === 0 ? (
        <div className="rounded-xl border border-rim bg-surface p-8 text-center">
          <p className="text-sm text-mist">Tài khoản chưa được cấp quyền nào. Liên hệ quản trị viên.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {visible.map((card) => (
            <Link
              key={card.key}
              href={card.href}
              className="group relative flex flex-col overflow-hidden rounded-xl border border-rim bg-surface p-6 transition-all duration-200 hover:-translate-y-0.5 hover:border-gold/50 hover:bg-surface-hi hover:shadow-[0_14px_32px_-16px_rgba(0,205,255,0.28)]"
            >
              <span
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-0 top-0 h-[2px] bg-gradient-to-r from-transparent via-gold/70 to-transparent opacity-0 transition-opacity duration-200 group-hover:opacity-100"
              />
              <div className="mb-4 flex items-start justify-between gap-4">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-rim bg-void transition-colors group-hover:border-gold/45 group-hover:bg-gold-ghost">
                  <card.icon className="h-4.5 w-4.5 text-mist transition-colors group-hover:text-gold" />
                </div>
                {card.count && (
                  <span className="text-right">
                    <span className="block font-mono text-2xl font-bold leading-none text-chalk tabular-nums">
                      {counts[card.key] ?? "…"}
                    </span>
                    <span className="mt-1 block text-[11px] font-medium text-dim">{card.countLabel}</span>
                  </span>
                )}
              </div>
              <h3 className="mb-1.5 text-base font-semibold tracking-tight text-chalk transition-colors group-hover:text-gold">
                {card.title}
              </h3>
              <p className="mb-5 flex-1 text-xs leading-relaxed text-mist">{card.description}</p>
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-gold-dim transition-colors group-hover:text-gold">
                Quản lý <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-1" />
              </span>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
