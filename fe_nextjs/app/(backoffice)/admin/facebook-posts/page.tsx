"use client";

import { useState } from "react";
import Link from "next/link";
import toast from "react-hot-toast";
import { ExternalLink, RotateCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  AdminPage, DataTable, FilterSelect, IconButton, RequirePermission, Toolbar, formatDate, td, th,
} from "@/components/admin/admin-ui";
import { useApi } from "@/components/admin/use-api";
import { P, useCan } from "@/lib/permissions";
import { apiErrorText, extractErrorMessage } from "@/lib/error";
import { facebookImportAdmin } from "@/services/content-admin.service";
import type { FacebookImportStatus, FacebookPostImport } from "@/types/admin-content";

const badge = {
  wait: "border-rim-hi text-mist",
  ok: "border-ok/40 bg-ok-dim text-ok",
  error: "border-danger/50 bg-danger-dim/80 text-danger",
};

function statusOf(item: FacebookPostImport): { label: string; cls: string } {
  if (item.importStatus === "Completed") return { label: "Đã tạo tin", cls: badge.ok };
  if (item.importStatus === "Failed") return { label: "Thất bại", cls: badge.error };
  return item.lastError ? { label: "Lỗi, sẽ thử lại", cls: badge.error } : { label: "Đang chờ", cls: badge.wait };
}

/** Graph API error 190 = expired or revoked access token: the one error an admin has to act on. */
const isTokenError = (error: string | null) => /\bcode 190\b/.test(error ?? "");

export default function FacebookPostsPage() {
  return (
    <RequirePermission code={P.facebookImports.list}>
      <FacebookPostList />
    </RequirePermission>
  );
}

function FacebookPostList() {
  const can = useCan();
  const [q, setQ] = useState({ filter: "", page: 1 });
  const [retrying, setRetrying] = useState<string | null>(null);
  const { data, loading, error, reload } = useApi(JSON.stringify(q), () =>
    facebookImportAdmin.list({
      onlyErrors: q.filter === "errors" || undefined,
      importStatus: q.filter && q.filter !== "errors" ? (q.filter as FacebookImportStatus) : undefined,
      page: q.page,
      pageSize: 20,
    }));

  const retry = async (id: string) => {
    setRetrying(id);
    try {
      const r = await facebookImportAdmin.retry(id);
      if (!r.success) return toast.error(apiErrorText(r));
      toast.success("Đã đưa vào hàng đợi, bài sẽ được xử lý trong ít giây");
      reload();
    } catch (e) { toast.error(extractErrorMessage(e)); } finally { setRetrying(null); }
  };

  return (
    <AdminPage title="Bài từ Facebook" subtitle="Nội dung"
      actions={<Button size="sm" variant="secondary" onClick={reload}>Tải lại</Button>}>
      <Toolbar>
        <FilterSelect label="Trạng thái" value={q.filter} onChange={(filter) => setQ({ filter, page: 1 })}>
          <option value="">Mọi trạng thái</option>
          <option value="errors">Đang có lỗi</option>
          <option value="Pending">Đang chờ hoặc sẽ thử lại</option>
          <option value="Completed">Đã tạo tin</option>
          <option value="Failed">Thất bại</option>
        </FilterSelect>
      </Toolbar>
      {error && <p className="mb-4 text-sm text-danger">{error}</p>}
      {data?.items.some((x) => isTokenError(x.lastError)) && (
        <p role="alert" className="mb-4 rounded-lg border border-danger/50 bg-danger-dim/80 px-4 py-3 text-sm text-danger">
          Page Access Token của fanpage đã hết hạn hoặc bị thu hồi. Cần thay token mới trên máy chủ rồi bấm “Thử lại ngay”.
        </p>
      )}
      <DataTable
        colSpan={5}
        data={data}
        loading={loading}
        empty="Không có bài viết nào."
        onPage={(page) => setQ((s) => ({ ...s, page }))}
        head={<>
          <th className={th}>Tin tức</th>
          <th className={th}>Trạng thái</th>
          <th className={th}>Nhận lúc</th>
          <th className={th}>Lần thử tiếp</th>
          <th className={`${th} text-right`}>Thao tác</th>
        </>}
        rows={(items) => items.map((x) => {
          const status = statusOf(x);
          return (
            <tr key={x.id} className="border-b border-rim/50 transition-colors hover:bg-surface-hi">
              <td className={td}>
                {x.postId && can(P.posts.get) && can(P.posts.update)
                  ? <Link href={`/admin/posts/${x.postId}/`} className="font-medium text-chalk hover:text-gold">{x.postTitle}</Link>
                  : <span className="text-mist">{x.postTitle ?? (x.importStatus === "Completed" ? "Tin đã bị xóa" : "Chưa tạo")}</span>}
                <p className="font-mono text-xs text-dim">{x.facebookPostId}</p>
                {x.lastError && <p className="mt-1 max-w-xl break-words text-xs text-danger">{x.lastError}</p>}
              </td>
              <td className={td}>
                <span className={`whitespace-nowrap border px-2 py-0.5 text-[10px] uppercase tracking-widest ${status.cls}`}>{status.label}</span>
              </td>
              <td className={`${td} text-xs text-dim`}>{formatDate(x.receivedAt)}</td>
              <td className={`${td} text-xs text-dim`}>{formatDate(x.nextAttemptAt)}</td>
              <td className={td}>
                <div className="flex justify-end gap-1">
                  <a href={`https://www.facebook.com/${x.facebookPostId}`} target="_blank" rel="noopener noreferrer"
                    title="Xem trên Facebook" aria-label="Xem trên Facebook"
                    className="flex h-8 w-8 items-center justify-center rounded-lg border border-rim bg-void/60 text-mist hover:border-gold/50 hover:bg-surface-hi hover:text-gold">
                    <ExternalLink className="h-3 w-3" />
                  </a>
                  {x.importStatus !== "Completed" && can(P.facebookImports.retry) && (
                    <IconButton title="Thử lại ngay" disabled={retrying === x.id} onClick={() => retry(x.id)}>
                      <RotateCw className="h-3 w-3" />
                    </IconButton>
                  )}
                </div>
              </td>
            </tr>
          );
        })}
      />
    </AdminPage>
  );
}
