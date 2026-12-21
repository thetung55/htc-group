"use client";

import { useParams } from "next/navigation";
import { ExternalLink } from "lucide-react";
import { RequirePermission, StatusBadge, formatDate } from "@/components/admin/admin-ui";
import { ArticleDetail, ButtonLink, DetailPage } from "@/components/admin/detail-view";
import { projectKindLabel } from "@/components/admin/project-form";
import { useApi } from "@/components/admin/use-api";
import { P, useCan } from "@/lib/permissions";
import { formatAreaRange, formatAreaSqm } from "@/lib/project-filter-url";
import { projectAdmin } from "@/services/content-admin.service";

export default function ViewProjectPage() {
  return (
    <RequirePermission code={P.projects.get}>
      <ViewProject />
    </RequirePermission>
  );
}

function ViewProject() {
  const { id } = useParams<{ id: string }>();
  const can = useCan();
  const state = useApi(`project:${id}`, () => projectAdmin.getById(id));
  return (
    <DetailPage
      id={id}
      state={state}
      title={(p) => p.title}
      subtitle="Chi tiết dự án"
      backHref="/admin/projects/"
      editHref={can(P.projects.update) ? `/admin/projects/${id}/` : undefined}
      actions={(p) => p.publishStatus === "Published" && (
        <ButtonLink href={`/du-an/${p.slug}/`} external><ExternalLink className="h-3.5 w-3.5" /> Xem trên web</ButtonLink>
      )}
    >
      {(p) => (
        <ArticleDetail item={p} fields={[
          ["Tiêu đề (EN)", p.titleEn],
          ["Đường dẫn", `/du-an/${p.slug}/`],
          ["Phân loại", projectKindLabel(p.kind)],
          ["Loại dự án", p.projectType?.name],
          ["Khoảng diện tích", p.projectAreaRange && formatAreaRange(p.projectAreaRange.minSqm, p.projectAreaRange.maxSqm)],
          ["Diện tích", p.areaSqm != null && formatAreaSqm(p.areaSqm)],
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
