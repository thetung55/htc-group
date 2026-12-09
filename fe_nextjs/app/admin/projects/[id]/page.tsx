"use client";

import { useParams } from "next/navigation";
import { AdminPage, RequirePermission } from "@/components/admin/admin-ui";
import { ProjectForm } from "@/components/admin/project-form";
import { useApi } from "@/components/admin/use-api";
import { FormSkeleton } from "@/components/ui/skeleton";
import { P } from "@/lib/permissions";
import { projectAdmin } from "@/services/content-admin.service";

export default function EditProjectPage() {
  return (
    <RequirePermission code={P.projects.update}>
      <EditProject />
    </RequirePermission>
  );
}

function EditProject() {
  const { id } = useParams<{ id: string }>();
  const { data, loading, error, reload } = useApi(`project:${id}`, () => projectAdmin.getById(id));
  return (
    <AdminPage title={data?.title ?? "Sửa dự án"} subtitle="Sửa dự án">
      {error ? <p className="text-sm text-danger">{error}</p>
        : !data || data.id !== id ? (loading ? <FormSkeleton /> : null)
        : <ProjectForm key={JSON.stringify(data)} initial={data} onSaved={reload} />}
    </AdminPage>
  );
}
