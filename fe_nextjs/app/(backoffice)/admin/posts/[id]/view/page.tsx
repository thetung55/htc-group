"use client";

import { useParams } from "next/navigation";
import { ExternalLink } from "lucide-react";
import { RequirePermission, StatusBadge, formatDate } from "@/components/admin/admin-ui";
import { ArticleDetail, ButtonLink, DetailPage } from "@/components/admin/detail-view";
import { postTypeLabel } from "@/components/admin/post-form";
import { useApi } from "@/components/admin/use-api";
import { P, useCan } from "@/lib/permissions";
import { postAdmin } from "@/services/content-admin.service";

export default function ViewPostPage() {
  return (
    <RequirePermission code={P.posts.get}>
      <ViewPost />
    </RequirePermission>
  );
}

function ViewPost() {
  const { id } = useParams<{ id: string }>();
  const can = useCan();
  const state = useApi(`post:${id}`, () => postAdmin.getById(id));
  return (
    <DetailPage
      id={id}
      state={state}
      title={(p) => p.title}
      subtitle="Chi tiết bài viết"
      backHref="/admin/posts/"
      editHref={can(P.posts.update) ? `/admin/posts/${id}/` : undefined}
      actions={(p) => p.publishStatus === "Published" && (
        <ButtonLink href={`/${p.slug}/`} external><ExternalLink className="h-3.5 w-3.5" /> Xem trên web</ButtonLink>
      )}
    >
      {(p) => (
        <ArticleDetail item={p} fields={[
          ["Tiêu đề (EN)", p.titleEn],
          ["Đường dẫn", `/${p.slug}/`],
          ["Loại", postTypeLabel(p.type)],
          ["Danh mục", p.categories.map((c) => c.name).join(", ")],
          ["Trạng thái", <StatusBadge key="status" status={p.publishStatus} />],
          ["Ngày đăng", formatDate(p.publishedAt)],
          ["Ghim lên đầu", p.isSticky ? "Có" : "Không"],
          ["Lượt xem", p.viewCount.toLocaleString("vi-VN")],
          ["Ngày tạo", formatDate(p.createdDate)],
          ["Cập nhật lần cuối", formatDate(p.updatedDate)],
        ]} />
      )}
    </DetailPage>
  );
}
