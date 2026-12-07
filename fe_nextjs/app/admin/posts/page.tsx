"use client";

import { useState } from "react";
import Link from "next/link";
import toast from "react-hot-toast";
import { ExternalLink, Pencil, Pin, Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  AdminPage, DataTable, FilterSelect, IconButton, RequirePermission, SearchBox, StatusBadge, Thumb, Toolbar,
  formatDate, td, th, useConfirm,
} from "@/components/admin/admin-ui";
import { CategoryOptions, useCategories } from "@/components/admin/content-fields";
import { POST_TYPES, postTypeLabel } from "@/components/admin/post-form";
import { useApi } from "@/components/admin/use-api";
import { P, useCan } from "@/lib/permissions";
import { apiErrorText, extractErrorMessage } from "@/lib/error";
import { postAdmin } from "@/services/content-admin.service";
import type { PublishStatus } from "@/types/admin-content";
import type { PostType } from "@/types/content";

export default function PostsPage() {
  return (
    <RequirePermission code={P.posts.list}>
      <PostList />
    </RequirePermission>
  );
}

function PostList() {
  const can = useCan();
  const [dialog, confirm] = useConfirm();
  const { categories } = useCategories("post");
  const [keyword, setKeyword] = useState("");
  const [q, setQ] = useState({ keyword: "", type: "", categoryId: "", publishStatus: "", page: 1 });
  const set = (patch: Partial<typeof q>) => setQ((s) => ({ ...s, page: 1, ...patch }));

  const { data, loading, error, reload } = useApi(JSON.stringify(q), () =>
    postAdmin.list({
      keyword: q.keyword,
      type: (q.type || undefined) as PostType | undefined,
      categoryId: q.categoryId,
      publishStatus: (q.publishStatus || undefined) as PublishStatus | undefined,
      page: q.page,
      pageSize: 20,
    }));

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
      <Toolbar>
        <SearchBox value={keyword} onChange={setKeyword} onSubmit={() => set({ keyword: keyword.trim() })} placeholder="Tìm theo tiêu đề, nội dung…" />
        <FilterSelect label="Loại bài viết" value={q.type} onChange={(v) => set({ type: v })}>
          <option value="">Mọi loại</option>
          {POST_TYPES.map((t) => <option key={t.value} value={t.value}>{t.label}</option>)}
        </FilterSelect>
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
        empty="Không có bài viết nào."
        onPage={(page) => setQ((s) => ({ ...s, page }))}
        head={<>
          <th className={th}>Bài viết</th>
          <th className={th}>Loại</th>
          <th className={th}>Danh mục</th>
          <th className={th}>Trạng thái</th>
          <th className={`${th} text-right`}>Lượt xem</th>
          <th className={th}>Ngày đăng</th>
          <th className={`${th} text-right`}>Thao tác</th>
        </>}
        rows={(items) => items.map((p) => (
          <tr key={p.id} className="border-b border-rim/50 transition-colors hover:bg-surface-hi">
            <td className={td}>
              <div className="flex items-center gap-3">
                <Thumb src={p.coverUrl} />
                <div className="min-w-0">
                  <span className="flex items-center gap-1.5">
                    {p.isSticky && <Pin className="h-3 w-3 shrink-0 text-gold" aria-label="Đã ghim" />}
                    {can(P.posts.get) && can(P.posts.update) ? (
                      <Link href={`/admin/posts/${p.id}/`} className="font-medium text-chalk hover:text-gold">{p.title}</Link>
                    ) : <span className="font-medium text-chalk">{p.title}</span>}
                  </span>
                  <p className="truncate text-xs text-dim">/{p.slug}/</p>
                </div>
              </div>
            </td>
            <td className={`${td} text-xs text-mist`}>{postTypeLabel(p.type)}</td>
            <td className={`${td} text-xs text-mist`}>{p.categories.map((c) => c.name).join(", ") || "—"}</td>
            <td className={td}><StatusBadge status={p.publishStatus} /></td>
            <td className={`${td} text-right text-xs text-mist`}>{p.viewCount.toLocaleString("vi-VN")}</td>
            <td className={`${td} text-xs text-dim`}>{formatDate(p.publishedAt)}</td>
            <td className={td}>
              <div className="flex justify-end gap-1">
                {p.publishStatus === "Published" && (
                  <a href={`/${p.slug}/`} target="_blank" rel="noopener" title="Xem trên web" aria-label="Xem trên web"
                    className="flex h-7 w-7 items-center justify-center border border-rim text-dim hover:border-rim-hi hover:text-chalk">
                    <ExternalLink className="h-3 w-3" />
                  </a>
                )}
                {can(P.posts.get) && can(P.posts.update) && (
                  <Link href={`/admin/posts/${p.id}/`} title="Sửa" aria-label="Sửa"
                    className="flex h-7 w-7 items-center justify-center border border-rim text-dim hover:border-rim-hi hover:text-chalk">
                    <Pencil className="h-3 w-3" />
                  </Link>
                )}
                {can(P.posts.delete) && (
                  <IconButton title="Xóa" danger onClick={() => remove(p.id, p.title)}><Trash2 className="h-3 w-3" /></IconButton>
                )}
              </div>
            </td>
          </tr>
        ))}
      />
      {dialog}
    </AdminPage>
  );
}
