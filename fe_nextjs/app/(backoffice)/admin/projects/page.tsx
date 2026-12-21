"use client";

import Link from "next/link";
import toast from "react-hot-toast";
import { ExternalLink, Layers, Pencil, Pin, Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  AdminPage, IconButton, RequirePermission, StatusBadge, Thumb, formatDate, useConfirm,
} from "@/components/admin/admin-ui";
import {
  ExternalIconLink, IconLink, ListTable, PUBLISH_OPTIONS, toQuery, useListState, type Column,
} from "@/components/admin/list-table";
import { PROJECT_KINDS, projectKindLabel, useProjectTypes } from "@/components/admin/project-form";
import { useApi } from "@/components/admin/use-api";
import { P, useCan } from "@/lib/permissions";
import { apiErrorText, extractErrorMessage } from "@/lib/error";
import { formatAreaRange, formatAreaSqm } from "@/lib/project-filter-url";
import { projectAdmin, type ContentListParams } from "@/services/content-admin.service";
import type { AdminProjectListItem } from "@/types/admin-content";

export default function ProjectsPage() {
  return (
    <RequirePermission code={P.projects.list}>
      <ProjectList />
    </RequirePermission>
  );
}

function ProjectList() {
  const can = useCan();
  const canView = can(P.projects.get);
  const [dialog, confirm] = useConfirm();
  const { types } = useProjectTypes();
  const list = useListState();
  const query = toQuery<ContentListParams>(list);
  const { data, loading, error, reload } = useApi(JSON.stringify(query), () => projectAdmin.list(query));

  const columns: Column<AdminProjectListItem>[] = [
    {
      key: "Title", header: "Dự án", sortable: true, className: "",
      filters: [{ key: "title", label: "Tiêu đề", type: "text" }],
      cell: (p) => (
        <div className="flex items-center gap-3">
          <Thumb src={p.coverUrl} />
          <div className="min-w-0">
            <span className="flex items-center gap-1.5">
              {p.isSticky && <Pin className="h-3 w-3 shrink-0 text-gold" aria-label="Đã ghim" />}
              {canView
                ? <Link href={`/admin/projects/${p.id}/view/`} className="font-medium text-chalk hover:text-gold">{p.title}</Link>
                : <span className="font-medium text-chalk">{p.title}</span>}
            </span>
            <p className="truncate text-xs text-dim">/du-an/{p.slug}/</p>
          </div>
        </div>
      ),
    },
    {
      key: "Kind", header: "Phân loại", sortable: true, cell: (p) => projectKindLabel(p.kind),
      filters: [{ key: "kind", label: "Phân loại", type: "select", options: PROJECT_KINDS }],
    },
    {
      key: "ProjectType", header: "Loại dự án", sortable: true, cell: (p) => p.projectType?.name ?? "—",
      filters: [{ key: "projectTypeId", label: "Loại dự án", type: "select", options: types.map((t) => ({ value: t.id, label: t.name })) }],
    },
    {
      key: "AreaSqm", header: "Diện tích", sortable: true,
      cell: (p) => (
        <>
          {p.projectAreaRange && <div className="text-gold">{formatAreaRange(p.projectAreaRange.minSqm, p.projectAreaRange.maxSqm)}</div>}
          {p.areaSqm != null ? <div className="text-dim">{formatAreaSqm(p.areaSqm)}</div> : !p.projectAreaRange && "—"}
        </>
      ),
      filters: [{ key: "area", label: "Diện tích (m²)", type: "number" }],
    },
    {
      key: "PublishStatus", header: "Trạng thái", sortable: true, cell: (p) => <StatusBadge status={p.publishStatus} />,
      filters: [{ key: "publishStatus", label: "Trạng thái", type: "select", options: PUBLISH_OPTIONS }],
    },
    {
      key: "ViewCount", header: "Lượt xem", align: "right", sortable: true, cell: (p) => p.viewCount.toLocaleString("vi-VN"),
      filters: [{ key: "views", label: "Lượt xem", type: "number" }],
    },
    {
      key: "PublishedAt", header: "Ngày đăng", sortable: true, className: "text-xs text-dim", cell: (p) => formatDate(p.publishedAt),
      filters: [{ key: "published", label: "Ngày đăng", type: "date" }],
    },
  ];

  const remove = async (id: string, title: string) => {
    if (!(await confirm(`Xóa dự án "${title}"? Thao tác không thể hoàn tác.`))) return;
    try {
      const r = await projectAdmin.remove(id);
      if (!r.success) return toast.error(apiErrorText(r));
      toast.success("Đã xóa dự án");
      reload();
    } catch (e) { toast.error(extractErrorMessage(e)); }
  };

  return (
    <AdminPage
      title="Dự án"
      subtitle="Nội dung"
      actions={
        <div className="flex flex-wrap items-center gap-2">
          {can(P.projectTypes.list) && (
            <Link href="/admin/projects/types/"><Button size="sm" variant="secondary"><Layers className="h-3.5 w-3.5" /> Loại dự án</Button></Link>
          )}
          {can(P.projects.create) && (
            <Link href="/admin/projects/new/"><Button size="sm"><Plus className="h-3.5 w-3.5" /> Thêm dự án</Button></Link>
          )}
        </div>
      }
    >
      <ListTable
        list={list}
        columns={columns}
        data={data}
        loading={loading}
        error={error}
        empty="Không có dự án nào."
        searchPlaceholder="Tìm theo tiêu đề, nội dung…"
        href={canView ? (p) => `/admin/projects/${p.id}/view/` : undefined}
        actions={(p) => <>
          {p.publishStatus === "Published" && (
            <ExternalIconLink href={`/du-an/${p.slug}/`} title="Xem trên web"><ExternalLink className="h-3.5 w-3.5" /></ExternalIconLink>
          )}
          {canView && can(P.projects.update) && (
            <IconLink href={`/admin/projects/${p.id}/`} title="Sửa"><Pencil className="h-3.5 w-3.5" /></IconLink>
          )}
          {can(P.projects.delete) && (
            <IconButton title="Xóa" danger onClick={() => remove(p.id, p.title)}><Trash2 className="h-3.5 w-3.5" /></IconButton>
          )}
        </>}
      />
      {dialog}
    </AdminPage>
  );
}
