"use client";

import { useEffect, useState } from "react";
import toast from "react-hot-toast";
import { Button } from "@/components/ui/button";
import { AdminPage, RequirePermission, formatDate } from "@/components/admin/admin-ui";
import { DetailFields, Drawer } from "@/components/admin/detail-view";
import { ListTable, toQuery, useListState, type Column } from "@/components/admin/list-table";
import { useApi } from "@/components/admin/use-api";
import { P, useCan } from "@/lib/permissions";
import { apiErrorText, extractErrorMessage } from "@/lib/error";
import { contactAdmin, type ContentListParams } from "@/services/content-admin.service";
import type { ContactMessage, ContactMessageStatus } from "@/types/admin-content";

const STATUS: Record<ContactMessageStatus, { label: string; cls: string }> = {
  New: { label: "Mới", cls: "border-gold-dim bg-gold-ghost text-gold" },
  Read: { label: "Đã xem", cls: "border-rim-hi text-mist" },
  Handled: { label: "Đã xử lý", cls: "border-ok/40 bg-ok-dim text-ok" },
};
const STATUSES = Object.keys(STATUS) as ContactMessageStatus[];

function StatusTag({ s }: { s: ContactMessageStatus }) {
  return <span className={`border px-2 py-0.5 text-[10px] uppercase tracking-widest ${STATUS[s].cls}`}>{STATUS[s].label}</span>;
}

export default function ContactsPage() {
  return (
    <RequirePermission code={P.contacts.list}>
      <ContactList />
    </RequirePermission>
  );
}

const COLUMNS: Column<ContactMessage>[] = [
  {
    key: "FullName", header: "Người gửi", sortable: true, className: "",
    cell: (m) => <><p className="text-chalk">{m.fullName}</p>{m.company && <p className="text-xs text-dim">{m.company}</p>}</>,
    filters: [{ key: "fullName", label: "Người gửi", type: "text" }, { key: "company", label: "Công ty", type: "text" }],
  },
  {
    key: "Email", header: "Liên hệ", sortable: true,
    cell: (m) => <><p>{m.email}</p>{m.phone && <p>{m.phone}</p>}</>,
    filters: [{ key: "email", label: "Email", type: "text" }, { key: "phone", label: "Số điện thoại", type: "text" }],
  },
  {
    key: "message", header: "Nội dung", className: "max-w-sm text-xs text-mist",
    cell: (m) => <p className="line-clamp-2">{m.message || "—"}</p>,
    filters: [{ key: "message", label: "Nội dung", type: "text" }],
  },
  {
    key: "MessageStatus", header: "Trạng thái", sortable: true, cell: (m) => <StatusTag s={m.messageStatus} />,
    filters: [{ key: "messageStatus", label: "Trạng thái", type: "select", options: STATUSES.map((s) => ({ value: s, label: STATUS[s].label })) }],
  },
  {
    key: "CreatedDate", header: "Ngày gửi", sortable: true, className: "text-xs text-dim", cell: (m) => formatDate(m.createdDate),
    filters: [{ key: "created", label: "Ngày gửi", type: "date" }],
  },
];

function ContactList() {
  const can = useCan();
  const list = useListState();
  const [openId, setOpenId] = useState<string | null>(null);
  const query = toQuery<ContentListParams>(list);
  const { data, loading, error, reload } = useApi(JSON.stringify(query), () => contactAdmin.list(query));

  return (
    <AdminPage title="Tin nhắn liên hệ" subtitle="Khách hàng">
      <ListTable
        list={list}
        columns={COLUMNS}
        data={data}
        loading={loading}
        error={error}
        empty="Chưa có tin nhắn nào."
        searchPlaceholder="Tìm theo tên, email, SĐT…"
        onOpen={can(P.contacts.get) ? (m) => setOpenId(m.id) : undefined}
        rowClassName={(m) => (m.messageStatus === "New" ? "font-medium" : "")}
      />
      {openId && <ContactDetail id={openId} onClose={() => { setOpenId(null); reload(); }} />}
    </AdminPage>
  );
}

function ContactDetail({ id, onClose }: { id: string; onClose: () => void }) {
  const can = useCan();
  const { data, error, reload } = useApi(`contact:${id}`, () => contactAdmin.getById(id));
  const [saving, setSaving] = useState<ContactMessageStatus | null>(null);
  const canStatus = can(P.contacts.status);
  const isNew = data?.messageStatus === "New";

  // Opening a new message marks it as read.
  useEffect(() => {
    if (!isNew || !canStatus) return;
    contactAdmin.setStatus(id, "Read").then((r) => r.success && reload()).catch(() => { /* stays "Mới" */ });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id, isNew, canStatus]);

  const setStatus = async (s: ContactMessageStatus) => {
    setSaving(s);
    try {
      const r = await contactAdmin.setStatus(id, s);
      if (!r.success) return toast.error(apiErrorText(r));
      toast.success(`Đã chuyển sang "${STATUS[s].label}"`);
      reload();
    } catch (e) { toast.error(extractErrorMessage(e)); } finally { setSaving(null); }
  };

  return (
    <Drawer
      title="Chi tiết tin nhắn"
      onClose={onClose}
      footer={data && canStatus && STATUSES.filter((s) => s !== data.messageStatus).map((s) => (
        <Button key={s} size="sm" variant={s === "Handled" ? "primary" : "secondary"} loading={saving === s} onClick={() => setStatus(s)}>
          Đánh dấu {STATUS[s].label.toLowerCase()}
        </Button>
      ))}
    >
      {error ? <p className="text-sm text-danger">{error}</p> : !data ? <p className="text-sm text-dim">Đang tải…</p> : <>
        <DetailFields fields={[
          ["Trạng thái", <StatusTag key="status" s={data.messageStatus} />],
          ["Họ tên", data.fullName],
          ["Email", <a key="email" href={`mailto:${data.email}`} className="text-gold hover:text-gold-hi">{data.email}</a>],
          ["Điện thoại", data.phone && <a href={`tel:${data.phone}`} className="text-gold hover:text-gold-hi">{data.phone}</a>],
          ["Công ty", data.company],
          ["Trang gửi", data.sourcePage],
          ["Ngày gửi", formatDate(data.createdDate)],
          ["Cập nhật lần cuối", formatDate(data.updatedDate)],
        ]} />
        <div className="whitespace-pre-wrap break-words rounded-lg border border-rim bg-void p-4 text-sm text-mist">{data.message || "(không có nội dung)"}</div>
      </>}
    </Drawer>
  );
}
