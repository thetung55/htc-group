"use client";

import { AdminPage, RequirePermission } from "@/components/admin/admin-ui";
import { DownloadForm } from "@/components/admin/download-form";
import { P } from "@/lib/permissions";

export default function NewDownloadPage() {
  return (
    <RequirePermission code={P.downloads.create}>
      <AdminPage title="Thêm tài liệu" subtitle="Tài liệu tải về">
        <DownloadForm />
      </AdminPage>
    </RequirePermission>
  );
}
