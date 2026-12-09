"use client";

import { useParams } from "next/navigation";
import { AdminPage, RequirePermission } from "@/components/admin/admin-ui";
import { DownloadForm } from "@/components/admin/download-form";
import { useApi } from "@/components/admin/use-api";
import { FormSkeleton } from "@/components/ui/skeleton";
import { P } from "@/lib/permissions";
import { downloadAdmin } from "@/services/content-admin.service";

export default function EditDownloadPage() {
  return (
    <RequirePermission code={P.downloads.update}>
      <EditDownload />
    </RequirePermission>
  );
}

function EditDownload() {
  const { id } = useParams<{ id: string }>();
  const { data, loading, error, reload } = useApi(`download:${id}`, () => downloadAdmin.getById(id));
  return (
    <AdminPage title={data?.title ?? "Sửa tài liệu"} subtitle="Sửa tài liệu">
      {error ? <p className="text-sm text-danger">{error}</p>
        : !data || data.id !== id ? (loading ? <FormSkeleton /> : null)
        : <DownloadForm key={JSON.stringify(data)} initial={data} onSaved={reload} />}
    </AdminPage>
  );
}
