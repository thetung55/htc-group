"use client";

import { useParams } from "next/navigation";
import { AdminPage, RequirePermission } from "@/components/admin/admin-ui";
import { PostForm } from "@/components/admin/post-form";
import { useApi } from "@/components/admin/use-api";
import { FormSkeleton } from "@/components/ui/skeleton";
import { P } from "@/lib/permissions";
import { postAdmin } from "@/services/content-admin.service";

export default function EditPostPage() {
  return (
    <RequirePermission code={P.posts.update}>
      <EditPost />
    </RequirePermission>
  );
}

function EditPost() {
  const { id } = useParams<{ id: string }>();
  const { data, loading, error, reload } = useApi(`post:${id}`, () => postAdmin.getById(id));
  return (
    <AdminPage title={data?.title ?? "Sửa bài viết"} subtitle="Sửa bài viết">
      {error ? <p className="text-sm text-danger">{error}</p>
        : !data || data.id !== id ? (loading ? <FormSkeleton /> : null)
        : <PostForm key={JSON.stringify(data)} initial={data} onSaved={reload} />}
    </AdminPage>
  );
}
