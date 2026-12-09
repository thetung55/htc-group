"use client";

import { AdminPage, RequirePermission } from "@/components/admin/admin-ui";
import { ProjectForm } from "@/components/admin/project-form";
import { P } from "@/lib/permissions";

export default function NewProjectPage() {
  return (
    <RequirePermission code={P.projects.create}>
      <AdminPage title="Thêm dự án" subtitle="Dự án">
        <ProjectForm />
      </AdminPage>
    </RequirePermission>
  );
}
