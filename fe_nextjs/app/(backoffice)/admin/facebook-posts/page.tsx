"use client";

import { useState } from "react";
import Link from "next/link";
import toast from "react-hot-toast";
import { ExternalLink, RotateCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { AdminPage, IconButton, RequirePermission, formatDate } from "@/components/admin/admin-ui";
import { DetailFields, Drawer, externalLink } from "@/components/admin/detail-view";
import { ExternalIconLink, ListTable, toQuery, useListState, type Column } from "@/components/admin/list-table";
import { useApi } from "@/components/admin/use-api";
import { PostNavigation } from "@/components/admin/post-navigation";
import { P, useCan } from "@/lib/permissions";
import { apiErrorText, extractErrorMessage } from "@/lib/error";
import { facebookImportAdmin, type ContentListParams } from "@/services/content-admin.service";
import type { FacebookImportStatus, FacebookPostImport } from "@/types/admin-content";

const badge = {
  wait: "border-rim-hi text-mist",
  ok: "border-ok/40 bg-ok-dim text-ok",
  error: "border-danger/50 bg-danger-dim/80 text-danger",
};

function StatusTag({ item }: { item: FacebookPostImport }) {
  const { label, cls } = item.importStatus === "Completed" ? { label: "Đã tạo tin", cls: badge.ok }
    : item.importStatus === "Failed" ? { label: "Thất bại", cls: badge.error }
    : item.lastError ? { label: "Lỗi, sẽ thử lại", cls: badge.error }
    : { label: "Đang chờ", cls: badge.wait };
  return <span className={`whitespace-nowrap border px-2 py-0.5 text-[10px] uppercase tracking-widest ${cls}`}>{label}</span>;
}

/** "Đang có lỗi" is not a status of the API: it is sent as `onlyErrors`. */
const ERRORS = "errors";
const STATUS_OPTIONS = [
  { value: ERRORS, label: "Đang có lỗi" },
  { value: "Pending", label: "Đang chờ hoặc sẽ thử lại" },
  { value: "Completed", label: "Đã tạo tin" },
  { value: "Failed", label: "Thất bại" },
];

const facebookUrl = (item: FacebookPostImport) => `https://www.facebook.com/${item.facebookPostId}`;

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
  const list = useListState();
  const [retrying, setRetrying] = useState<string | null>(null);
  const [viewingId, setViewingId] = useState<string | null>(null);
  const { importStatus, ...rest } = toQuery<ContentListParams & { importStatus?: FacebookImportStatus | typeof ERRORS }>(list);
  const query = importStatus === ERRORS ? { ...rest, onlyErrors: true } : { ...rest, importStatus };
  const { data, loading, error, reload } = useApi(JSON.stringify(query), () => facebookImportAdmin.list(query));
  const viewing = data?.items.find((x) => x.id === viewingId);
  const canRetry = (x: FacebookPostImport) => x.importStatus !== "Completed" && can(P.facebookImports.retry);

  const newsLink = (x: FacebookPostImport) => x.postId && can(P.posts.get)
    ? <Link href={`/admin/posts/${x.postId}/view/`} className="font-medium text-chalk hover:text-gold">{x.postTitle}</Link>
    : <span className="text-mist">{x.postTitle ?? (x.importStatus === "Completed" ? "Tin đã bị xóa" : "Chưa tạo")}</span>;

  const columns: Column<FacebookPostImport>[] = [
    {
      key: "PostTitle", header: "Tin tức", sortable: true, className: "",
      cell: (x) => <>
        {newsLink(x)}
        <p className="font-mono text-xs text-dim">{x.facebookPostId}</p>
        {x.lastError && <p className="mt-1 line-clamp-2 max-w-xl break-words text-xs text-danger">{x.lastError}</p>}
      </>,
      filters: [{ key: "postTitle", label: "Tiêu đề tin", type: "text" }],
    },
    {
      key: "ImportStatus", header: "Trạng thái", sortable: true, cell: (x) => <StatusTag item={x} />,
      filters: [{ key: "importStatus", label: "Trạng thái", type: "select", options: STATUS_OPTIONS }],
    },
    {
      key: "ReceivedAt", header: "Nhận lúc", sortable: true, className: "text-xs text-dim", cell: (x) => formatDate(x.receivedAt),
      filters: [{ key: "received", label: "Nhận lúc", type: "date" }],
    },
    {
      key: "NextAttemptAt", header: "Lần thử tiếp", sortable: true, className: "text-xs text-dim", cell: (x) => formatDate(x.nextAttemptAt),
      filters: [{ key: "nextAttempt", label: "Lần thử tiếp", type: "date" }],
    },
  ];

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
    <AdminPage title="Bài từ Facebook" subtitle="Nội dung / Bài viết"
      actions={<Button size="sm" variant="secondary" onClick={reload}>Tải lại</Button>}>
      <PostNavigation active="facebook" />
      {data?.items.some((x) => isTokenError(x.lastError)) && (
        <p role="alert" className="mb-4 rounded-lg border border-danger/50 bg-danger-dim/80 px-4 py-3 text-sm text-danger">
          Page Access Token của fanpage đã hết hạn hoặc bị thu hồi. Cần thay token mới trên máy chủ rồi bấm “Thử lại ngay”.
        </p>
      )}
      <ListTable
        list={list}
        columns={columns}
        data={data}
        loading={loading}
        error={error}
        empty="Không có bài viết nào."
        searchPlaceholder="Tìm theo tiêu đề, mã bài, lỗi…"
        onOpen={(x) => setViewingId(x.id)}
        actions={(x) => <>
          <ExternalIconLink href={facebookUrl(x)} title="Xem trên Facebook"><ExternalLink className="h-3.5 w-3.5" /></ExternalIconLink>
          {canRetry(x) && (
            <IconButton title="Thử lại ngay" disabled={retrying === x.id} onClick={() => retry(x.id)}><RotateCw className="h-3.5 w-3.5" /></IconButton>
          )}
        </>}
      />
      {viewing && (
        <Drawer title="Chi tiết bài từ Facebook" onClose={() => setViewingId(null)}
          footer={canRetry(viewing) && (
            <Button size="sm" loading={retrying === viewing.id} onClick={() => retry(viewing.id)}><RotateCw className="h-3.5 w-3.5" /> Thử lại ngay</Button>
          )}>
          <DetailFields fields={[
            ["Trạng thái", <StatusTag key="status" item={viewing} />],
            ["Tin tức", newsLink(viewing)],
            ["Mã bài Facebook", viewing.facebookPostId],
            ["Bài gốc", externalLink(facebookUrl(viewing))],
            ["Nhận lúc", formatDate(viewing.receivedAt)],
            ["Hoàn thành lúc", formatDate(viewing.completedAt)],
            ["Số lần lỗi", viewing.failedAttempts],
            ["Lần thử tiếp", formatDate(viewing.nextAttemptAt)],
            ["Lỗi gần nhất", viewing.lastError && <span className="text-danger">{viewing.lastError}</span>],
          ]} />
        </Drawer>
      )}
    </AdminPage>
  );
}
