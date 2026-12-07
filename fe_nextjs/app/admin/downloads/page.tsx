"use client";

import { useState } from "react";
import Link from "next/link";
import toast from "react-hot-toast";
import { Pencil, Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  AdminPage, DataTable, FilterSelect, IconButton, RequirePermission, SearchBox, StatusBadge, Thumb, Toolbar,
  formatBytes, td, th, useConfirm,
} from "@/components/admin/admin-ui";
import { CategoryOptions, useCategories } from "@/components/admin/content-fields";
import { useApi } from "@/components/admin/use-api";
import { P, useCan } from "@/lib/permissions";
import { apiErrorText, extractErrorMessage } from "@/lib/error";
import { downloadAdmin } from "@/services/content-admin.service";
import type { PublishStatus } from "@/types/admin-content";

export default function DownloadsPage() {
  return (
    <RequirePermission code={P.downloads.list}>
      <DownloadList />
    </RequirePermission>
  );
}

function DownloadList() {
  const can = useCan();
  const [dialog, confirm] = useConfirm();
  const { categories } = useCategories("download");
  const [keyword, setKeyword] = useState("");
  const [q, setQ] = useState({ keyword: "", categoryId: "", publishStatus: "", page: 1 });
  const set = (patch: Partial<typeof q>) => setQ((s) => ({ ...s, page: 1, ...patch }));
  const { data, loading, error, reload } = useApi(JSON.stringify(q), () =>
    downloadAdmin.list({ ...q, publishStatus: (q.publishStatus || undefined) as PublishStatus | undefined, pageSize: 20 }));
  const canEdit = can(P.downloads.get) && can(P.downloads.update);

  const remove = async (id: string, title: string) => {
    if (!(await confirm(`Xóa tài liệu "${title}"?`))) return;
    try {
      const r = await downloadAdmin.remove(id);
      if (!r.success) return toast.error(apiErrorText(r));
      toast.success("Đã xóa tài liệu");
      reload();
    } catch (e) { toast.error(extractErrorMessage(e)); }
  };

  return (
    <AdminPage title="Tài liệu tải về" subtitle="Nội dung"
      actions={can(P.downloads.create) && (
        <Link href="/admin/downloads/new/"><Button size="sm"><Plus className="h-3.5 w-3.5" /> Thêm tài liệu</Button></Link>
      )}>
      <Toolbar>
        <SearchBox value={keyword} onChange={setKeyword} onSubmit={() => set({ keyword: keyword.trim() })} placeholder="Tìm theo tên…" />
        <FilterSelect label="Danh mục" value={q.categoryId} onChange={(v) => set({ categoryId: v })}>
          <option value="">Tất cả danh mục</option>
          <CategoryOptions categories={categories} />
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
        empty="Không có tài liệu nào."
        onPage={(page) => setQ((s) => ({ ...s, page }))}
        head={<>
          <th className={th}>Tài liệu</th>
          <th className={th}>Danh mục</th>
          <th className={th}>Loại</th>
          <th className={`${th} text-right`}>Dung lượng</th>
          <th className={`${th} text-right`}>Lượt tải</th>
          <th className={th}>Trạng thái</th>
          <th className={`${th} text-right`}>Thao tác</th>
        </>}
        rows={(items) => items.map((d) => (
          <tr key={d.id} className="border-b border-rim/50 transition-colors hover:bg-surface-hi">
            <td className={td}>
              <div className="flex items-center gap-3">
                <Thumb src={d.coverUrl} />
                <div className="min-w-0">
                  {canEdit ? <Link href={`/admin/downloads/${d.id}/`} className="font-medium text-chalk hover:text-gold">{d.title}</Link>
                    : <span className="font-medium text-chalk">{d.title}</span>}
                  <p className="truncate text-xs text-dim">{d.externalUrl ? "Đường dẫn ngoài" : d.fileUrl?.split("/").pop() ?? "—"}</p>
                </div>
              </div>
            </td>
            <td className={`${td} text-xs text-mist`}>{d.categories.map((c) => c.name).join(", ") || "—"}</td>
            <td className={`${td} text-xs text-mist`}>{d.fileType === "Other" ? "Khác" : d.fileType.toUpperCase()}</td>
            <td className={`${td} text-right text-xs text-mist`}>{formatBytes(d.fileSizeBytes)}</td>
            <td className={`${td} text-right text-xs text-mist`}>{d.downloadCount.toLocaleString("vi-VN")}</td>
            <td className={td}><StatusBadge status={d.publishStatus} /></td>
            <td className={td}>
              <div className="flex justify-end gap-1">
                {canEdit && (
                  <Link href={`/admin/downloads/${d.id}/`} title="Sửa" aria-label="Sửa"
                    className="flex h-7 w-7 items-center justify-center border border-rim text-dim hover:border-rim-hi hover:text-chalk">
                    <Pencil className="h-3 w-3" />
                  </Link>
                )}
                {can(P.downloads.delete) && <IconButton title="Xóa" danger onClick={() => remove(d.id, d.title)}><Trash2 className="h-3 w-3" /></IconButton>}
              </div>
            </td>
          </tr>
        ))}
      />
      {dialog}
    </AdminPage>
  );
}
