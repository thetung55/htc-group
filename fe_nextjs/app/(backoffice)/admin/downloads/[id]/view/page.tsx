"use client";

import { useParams } from "next/navigation";
import { Panel, RequirePermission, StatusBadge, formatBytes, formatDate } from "@/components/admin/admin-ui";
import { DetailFields, DetailImage, DetailPage, externalLink } from "@/components/admin/detail-view";
import { fileTypeLabel } from "@/components/admin/download-form";
import { useApi } from "@/components/admin/use-api";
import { P, useCan } from "@/lib/permissions";
import { downloadAdmin } from "@/services/content-admin.service";

export default function ViewDownloadPage() {
  return (
    <RequirePermission code={P.downloads.get}>
      <ViewDownload />
    </RequirePermission>
  );
}

function ViewDownload() {
  const { id } = useParams<{ id: string }>();
  const can = useCan();
  const state = useApi(`download:${id}`, () => downloadAdmin.getById(id));
  return (
    <DetailPage
      id={id}
      state={state}
      title={(d) => d.title}
      subtitle="Chi tiết tài liệu"
      backHref="/admin/downloads/"
      editHref={can(P.downloads.update) ? `/admin/downloads/${id}/` : undefined}
    >
      {(d) => (
        <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_380px]">
          <Panel title="Thông tin">
            <DetailFields fields={[
              ["Tên tài liệu", d.title],
              ["Tên tài liệu (EN)", d.titleEn],
              ["Slug", d.slug],
              ["Danh mục", d.categories.map((c) => c.name).join(", ")],
              ["Nguồn tệp", d.externalUrl ? "Đường dẫn ngoài" : d.fileMediaId ? "Thư viện media" : "Chưa có tệp"],
              ["Tệp tải về", externalLink(d.externalUrl ?? d.fileUrl)],
              ["Loại tệp", fileTypeLabel(d.fileType)],
              ["Dung lượng", formatBytes(d.fileSizeBytes)],
              ["Lượt tải", d.downloadCount.toLocaleString("vi-VN")],
              ["Thứ tự", d.sortOrder],
              ["Trạng thái", <StatusBadge key="status" status={d.publishStatus} />],
              ["Ngày đăng", formatDate(d.publishedAt)],
              ["Ngày tạo", formatDate(d.createdDate)],
              ["Cập nhật lần cuối", formatDate(d.updatedDate)],
            ]} />
          </Panel>
          <Panel title="Ảnh đại diện"><DetailImage src={d.coverUrl} alt={d.title} /></Panel>
        </div>
      )}
    </DetailPage>
  );
}
