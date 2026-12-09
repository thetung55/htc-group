"use client";

import { AdminPage, RequirePermission } from "@/components/admin/admin-ui";
import { PostForm } from "@/components/admin/post-form";
import { P } from "@/lib/permissions";

export default function NewPostPage() {
  return (
    <RequirePermission code={P.posts.create}>
      <AdminPage title="Thêm bài viết" subtitle="Bài viết">
        <PostForm />
      </AdminPage>
    </RequirePermission>
  );
}
