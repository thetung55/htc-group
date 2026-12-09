"use client";

import { useState } from "react";
import Link from "next/link";
import toast from "react-hot-toast";
import { ExternalLink, Layers, Pencil, Pin, Plus, Ruler, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  AdminPage, DataTable, FilterSelect, IconButton, RequirePermission, SearchBox, StatusBadge, Thumb, Toolbar,
  formatDate, td, th, useConfirm,
} from "@/components/admin/admin-ui";
import { PROJECT_KINDS, projectKindLabel, useProjectTypes } from "@/components/admin/project-form";
import { useApi } from "@/components/admin/use-api";
import { P, useCan } from "@/lib/permissions";
import { apiErrorText, extractErrorMessage } from "@/lib/error";
import { formatAreaSqm } from "@/lib/project-filter-url";
import { projectAdmin } from "@/services/content-admin.service";
import type { PublishStatus } from "@/types/admin-content";
import type { ProjectKind } from "@/types/content";

export default function ProjectsPage() {
  return (
    <RequirePermission code={P.projects.list}>
      <ProjectList />
    </RequirePermission>
  );
}

function ProjectList() {
  const can = useCan();
  const [dialog, confirm] = useConfirm();
  const { types } = useProjectTypes();
  const [keyword, setKeyword] = useState("");
  const [q, setQ] = useState({ keyword: "", kind: "", projectTypeId: "", publishStatus: "", page: 1 });
  const set = (patch: Partial<typeof q>) => setQ((s) => ({ ...s, page: 1, ...patch }));

  const { data, loading, error, reload } = useApi(JSON.stringify(q), () =>
    projectAdmin.list({
      keyword: q.keyword,
      kind: (q.kind || undefined) as ProjectKind | undefined,
      projectTypeId: q.projectTypeId || undefined,
      publishStatus: (q.publishStatus || undefined) as PublishStatus | undefined,
      page: q.page,
      pageSize: 20,
    }));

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
          {can(P.projectAreaRanges.list) && (
            <Link href="/admin/projects/area-ranges/"><Button size="sm" variant="secondary"><Ruler className="h-3.5 w-3.5" /> Khoảng diện tích</Button></Link>
          )}
          {can(P.projects.create) && (
            <Link href="/admin/projects/new/"><Button size="sm"><Plus className="h-3.5 w-3.5" /> Thêm dự án</Button></Link>
          )}
        </div>
      }
    >
      <Toolbar>
        <SearchBox value={keyword} onChange={setKeyword} onSubmit={() => set({ keyword: keyword.trim() })} placeholder="Tìm theo tiêu đề, nội dung…" />
        <FilterSelect label="Phân loại" value={q.kind} onChange={(v) => set({ kind: v })}>
          <option value="">Mọi phân loại</option>
          {PROJECT_KINDS.map((k) => <option key={k.value} value={k.value}>{k.label}</option>)}
        </FilterSelect>
        <FilterSelect label="Loại dự án" value={q.projectTypeId} onChange={(v) => set({ projectTypeId: v })}>
          <option value="">Tất cả loại dự án</option>
          {types.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
        </FilterSelect>
        <FilterSelect label="Trạng thái" value={q.publishStatus} onChange={(v) => set({ publishStatus: v })}>
          <option value="">Mọi trạng thái</option>
          <option value="Published">Đã xuất bản</option>
          <option value="Draft">Nháp</option>
        </FilterSelect>
      </Toolbar>
      {error && <p className="mb-4 text-sm text-danger">{error}</p>}

      <DataTable
        colSpan={7}
        data={data}
        loading={loading}
        empty="Không có dự án nào."
        onPage={(page) => setQ((s) => ({ ...s, page }))}
        head={<>
          <th className={th}>Dự án</th>
          <th className={th}>Phân loại</th>
          <th className={th}>Loại / Diện tích</th>
          <th className={th}>Trạng thái</th>
          <th className={`${th} text-right`}>Lượt xem</th>
          <th className={th}>Ngày đăng</th>
          <th className={`${th} text-right`}>Thao tác</th>
        </>}
        rows={(items) => items.map((p) => (
          <tr key={p.id} className="border-b border-rim/50 transition-colors hover:bg-surface-hi">
            <td className={td}>
              <div className="flex items-center gap-3">
                <Thumb src={p.coverUrl} />
                <div className="min-w-0">
                  <span className="flex items-center gap-1.5">
                    {p.isSticky && <Pin className="h-3 w-3 shrink-0 text-gold" aria-label="Đã ghim" />}
                    {can(P.projects.get) && can(P.projects.update) ? (
                      <Link href={`/admin/projects/${p.id}/`} className="font-medium text-chalk hover:text-gold">{p.title}</Link>
                    ) : <span className="font-medium text-chalk">{p.title}</span>}
                  </span>
                  <p className="truncate text-xs text-dim">/du-an/{p.slug}/</p>
                </div>
              </div>
            </td>
            <td className={`${td} text-xs text-mist`}>{projectKindLabel(p.kind)}</td>
            <td className={`${td} text-xs text-mist`}>
              <div>{p.projectType?.name ?? "—"}</div>
              {p.areaSqm != null && <div className="text-dim">{formatAreaSqm(p.areaSqm)}</div>}
            </td>
            <td className={td}><StatusBadge status={p.publishStatus} /></td>
            <td className={`${td} text-right text-xs text-mist`}>{p.viewCount.toLocaleString("vi-VN")}</td>
            <td className={`${td} text-xs text-dim`}>{formatDate(p.publishedAt)}</td>
            <td className={td}>
              <div className="flex justify-end gap-1">
                {p.publishStatus === "Published" && (
                  <a href={`/du-an/${p.slug}/`} target="_blank" rel="noopener" title="Xem trên web" aria-label="Xem trên web"
                    className="flex h-7 w-7 items-center justify-center border border-rim text-dim hover:border-rim-hi hover:text-chalk">
                    <ExternalLink className="h-3 w-3" />
                  </a>
                )}
                {can(P.projects.get) && can(P.projects.update) && (
                  <Link href={`/admin/projects/${p.id}/`} title="Sửa" aria-label="Sửa"
                    className="flex h-7 w-7 items-center justify-center border border-rim text-dim hover:border-rim-hi hover:text-chalk">
                    <Pencil className="h-3 w-3" />
                  </Link>
                )}
                {can(P.projects.delete) && (
                  <IconButton title="Xóa" danger onClick={() => remove(p.id, p.title)}><Trash2 className="h-3 w-3" /></IconButton>
                )}
              </div>
            </td>
          </tr>
        ))}
      />
      {dialog}
    </AdminPage>
  );
}
