"use client";

import Link from "next/link";
import toast from "react-hot-toast";
import { Pencil, Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  AdminPage, IconButton, RequirePermission, StatusBadge, Thumb, formatBytes, useConfirm,
} from "@/components/admin/admin-ui";
import { categoryOptions, useCategories } from "@/components/admin/content-fields";
import { FILE_TYPES, fileTypeLabel } from "@/components/admin/download-form";
import { IconLink, ListTable, PUBLISH_OPTIONS, toQuery, useListState, type Column } from "@/components/admin/list-table";
import { useApi } from "@/components/admin/use-api";
import { P, useCan } from "@/lib/permissions";
import { apiErrorText, extractErrorMessage } from "@/lib/error";
import { downloadAdmin, type ContentListParams } from "@/services/content-admin.service";
import type { AdminDownloadFile } from "@/types/admin-content";

export default function DownloadsPage() {
  return (
    <RequirePermission code={P.downloads.list}>
      <DownloadList />
    </RequirePermission>
  );
}

const megabytes = (v: unknown) => (v === undefined ? undefined : Math.round(Number(v) * 1024 * 1024));

function DownloadList() {
  const can = useCan();
  const canView = can(P.downloads.get);
  const [dialog, confirm] = useConfirm();
  const { categories } = useCategories("download");
  const list = useListState();
  // The size filter is entered in MB; the API takes bytes.
  const { sizeMbFrom, sizeMbTo, ...rest } = toQuery<ContentListParams>(list);
  const query: ContentListParams = { ...rest, sizeFrom: megabytes(sizeMbFrom), sizeTo: megabytes(sizeMbTo) };
  const { data, loading, error, reload } = useApi(JSON.stringify(query), () => downloadAdmin.list(query));

  const columns: Column<AdminDownloadFile>[] = [
    {
      key: "Title", header: "Tài liệu", sortable: true, className: "",
      filters: [{ key: "title", label: "Tên tài liệu", type: "text" }],
      cell: (d) => (
        <div className="flex items-center gap-3">
          <Thumb src={d.coverUrl} />
          <div className="min-w-0">
            {canView
              ? <Link href={`/admin/downloads/${d.id}/view/`} className="font-medium text-chalk hover:text-gold">{d.title}</Link>
              : <span className="font-medium text-chalk">{d.title}</span>}
            <p className="truncate text-xs text-dim">{d.externalUrl ? "Đường dẫn ngoài" : d.fileUrl?.split("/").pop() ?? "Chưa có tệp"}</p>
          </div>
        </div>
      ),
    },
    {
      key: "categories", header: "Danh mục", cell: (d) => d.categories.map((c) => c.name).join(", ") || "—",
      filters: [{ key: "categoryId", label: "Danh mục", type: "select", options: categoryOptions(categories) }],
    },
    {
      key: "FileType", header: "Loại", sortable: true, cell: (d) => fileTypeLabel(d.fileType),
      filters: [{ key: "fileType", label: "Loại tệp", type: "select", options: FILE_TYPES.map((t) => ({ value: t, label: fileTypeLabel(t) })) }],
    },
    {
      key: "FileSizeBytes", header: "Dung lượng", align: "right", sortable: true, cell: (d) => formatBytes(d.fileSizeBytes),
      filters: [{ key: "sizeMb", label: "Dung lượng (MB)", type: "number" }],
    },
    {
      key: "DownloadCount", header: "Lượt tải", align: "right", sortable: true, cell: (d) => d.downloadCount.toLocaleString("vi-VN"),
      filters: [{ key: "downloads", label: "Lượt tải", type: "number" }],
    },
    {
      key: "PublishStatus", header: "Trạng thái", sortable: true, cell: (d) => <StatusBadge status={d.publishStatus} />,
      filters: [{ key: "publishStatus", label: "Trạng thái", type: "select", options: PUBLISH_OPTIONS }],
    },
  ];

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
      <ListTable
        list={list}
        columns={columns}
        data={data}
        loading={loading}
        error={error}
        empty="Không có tài liệu nào."
        searchPlaceholder="Tìm theo tên…"
        href={canView ? (d) => `/admin/downloads/${d.id}/view/` : undefined}
        actions={(d) => <>
          {canView && can(P.downloads.update) && (
            <IconLink href={`/admin/downloads/${d.id}/`} title="Sửa"><Pencil className="h-3.5 w-3.5" /></IconLink>
          )}
          {can(P.downloads.delete) && (
            <IconButton title="Xóa" danger onClick={() => remove(d.id, d.title)}><Trash2 className="h-3.5 w-3.5" /></IconButton>
          )}
        </>}
      />
      {dialog}
    </AdminPage>
  );
}
