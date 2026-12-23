"use client";

import Link from "next/link";
import toast from "react-hot-toast";
import { ExternalLink, Pencil, Pin, Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  AdminPage, IconButton, RequirePermission, StatusBadge, Thumb, formatDate, useConfirm,
} from "@/components/admin/admin-ui";
import { categoryOptions, useCategories } from "@/components/admin/content-fields";
import {
  ExternalIconLink, IconLink, ListTable, PUBLISH_OPTIONS, toQuery, useListState, type Column,
} from "@/components/admin/list-table";
import { POST_TYPES, postTypeLabel } from "@/components/admin/post-form";
import { useApi } from "@/components/admin/use-api";
import { PostNavigation } from "@/components/admin/post-navigation";
import { P, useCan } from "@/lib/permissions";
import { apiErrorText, extractErrorMessage } from "@/lib/error";
import { postAdmin, type ContentListParams } from "@/services/content-admin.service";
import type { AdminPostListItem } from "@/types/admin-content";

export default function PostsPage() {
  return (
    <RequirePermission code={P.posts.list}>
      <PostList />
    </RequirePermission>
  );
}

function PostList() {
  const can = useCan();
  const canView = can(P.posts.get);
  const [dialog, confirm] = useConfirm();
  const { categories } = useCategories("post");
  const list = useListState();
  const query = toQuery<ContentListParams>(list);
  const { data, loading, error, reload } = useApi(JSON.stringify(query), () => postAdmin.list(query));

  const columns: Column<AdminPostListItem>[] = [
    {
      key: "Title", header: "Bài viết", sortable: true, className: "",
      filters: [{ key: "title", label: "Tiêu đề", type: "text" }],
      cell: (p) => (
        <div className="flex items-center gap-3">
          <Thumb src={p.coverUrl} />
          <div className="min-w-0">
            <span className="flex items-center gap-1.5">
              {p.isSticky && <Pin className="h-3 w-3 shrink-0 text-gold" aria-label="Đã ghim" />}
              {canView
                ? <Link href={`/admin/posts/${p.id}/view/`} className="font-medium text-chalk hover:text-gold">{p.title}</Link>
                : <span className="font-medium text-chalk">{p.title}</span>}
            </span>
            <p className="truncate text-xs text-dim">/{p.slug}/</p>
          </div>
        </div>
      ),
    },
    {
      key: "Type", header: "Loại", sortable: true, cell: (p) => postTypeLabel(p.type),
      filters: [{ key: "type", label: "Loại bài viết", type: "select", options: POST_TYPES }],
    },
    {
      key: "categories", header: "Danh mục", cell: (p) => p.categories.map((c) => c.name).join(", ") || "—",
      filters: [{ key: "categoryId", label: "Danh mục", type: "select", options: categoryOptions(categories) }],
    },
    {
      key: "PublishStatus", header: "Trạng thái", sortable: true, cell: (p) => <StatusBadge status={p.publishStatus} />,
      filters: [{ key: "publishStatus", label: "Trạng thái", type: "select", options: PUBLISH_OPTIONS }],
    },
    {
      key: "ViewCount", header: "Lượt xem", align: "right", sortable: true, cell: (p) => p.viewCount.toLocaleString("vi-VN"),
      filters: [{ key: "views", label: "Lượt xem", type: "number" }],
    },
    {
      key: "PublishedAt", header: "Ngày đăng", sortable: true, className: "text-xs text-dim", cell: (p) => formatDate(p.publishedAt),
      filters: [{ key: "published", label: "Ngày đăng", type: "date" }],
    },
  ];

  const remove = async (id: string, title: string) => {
    if (!(await confirm(`Xóa bài viết "${title}"? Thao tác không thể hoàn tác.`))) return;
    try {
      const r = await postAdmin.remove(id);
      if (!r.success) return toast.error(apiErrorText(r));
      toast.success("Đã xóa bài viết");
      reload();
    } catch (e) { toast.error(extractErrorMessage(e)); }
  };

  return (
    <AdminPage title="Bài viết" subtitle="Nội dung"
      actions={can(P.posts.create) && (
        <Link href="/admin/posts/new/"><Button size="sm"><Plus className="h-3.5 w-3.5" /> Thêm bài viết</Button></Link>
      )}>
      <PostNavigation active="posts" />
      <ListTable
        list={list}
        columns={columns}
        data={data}
        loading={loading}
        error={error}
        empty="Không có bài viết nào."
        searchPlaceholder="Tìm theo tiêu đề, nội dung…"
        href={canView ? (p) => `/admin/posts/${p.id}/view/` : undefined}
        actions={(p) => <>
          {p.publishStatus === "Published" && (
            <ExternalIconLink href={`/${p.slug}/`} title="Xem trên web"><ExternalLink className="h-3.5 w-3.5" /></ExternalIconLink>
          )}
          {canView && can(P.posts.update) && (
            <IconLink href={`/admin/posts/${p.id}/`} title="Sửa"><Pencil className="h-3.5 w-3.5" /></IconLink>
          )}
          {can(P.posts.delete) && (
            <IconButton title="Xóa" danger onClick={() => remove(p.id, p.title)}><Trash2 className="h-3.5 w-3.5" /></IconButton>
          )}
        </>}
      />
      {dialog}
    </AdminPage>
  );
}
