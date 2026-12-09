"use client";

import { useEffect, useState } from "react";
import toast from "react-hot-toast";
import { Eye } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  AdminPage, DataTable, FilterSelect, IconButton, Modal, RequirePermission, SearchBox, Toolbar, formatDate, td, th,
} from "@/components/admin/admin-ui";
import { useApi } from "@/components/admin/use-api";
import { P, useCan } from "@/lib/permissions";
import { apiErrorText, extractErrorMessage } from "@/lib/error";
import { contactAdmin } from "@/services/content-admin.service";
import type { ContactMessage, ContactMessageStatus } from "@/types/admin-content";

const STATUS: Record<ContactMessageStatus, { label: string; cls: string }> = {
  New: { label: "Mới", cls: "border-gold-dim bg-gold-ghost text-gold" },
  Read: { label: "Đã xem", cls: "border-rim-hi text-mist" },
  Handled: { label: "Đã xử lý", cls: "border-ok/40 bg-ok-dim text-ok" },
};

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

function ContactList() {
  const can = useCan();
  const [keyword, setKeyword] = useState("");
  const [q, setQ] = useState({ keyword: "", messageStatus: "", page: 1 });
  const [openId, setOpenId] = useState<string | null>(null);
  const { data, loading, error, reload } = useApi(JSON.stringify(q), () =>
    contactAdmin.list({ ...q, messageStatus: (q.messageStatus || undefined) as ContactMessageStatus | undefined, pageSize: 20 }));

  return (
    <AdminPage title="Tin nhắn liên hệ" subtitle="Khách hàng">
      <Toolbar>
        <SearchBox value={keyword} onChange={setKeyword} onSubmit={() => setQ({ ...q, keyword: keyword.trim(), page: 1 })} placeholder="Tìm theo tên, email, SĐT…" />
        <FilterSelect label="Trạng thái" value={q.messageStatus} onChange={(v) => setQ({ ...q, messageStatus: v, page: 1 })}>
          <option value="">Mọi trạng thái</option>
          {(Object.keys(STATUS) as ContactMessageStatus[]).map((s) => <option key={s} value={s}>{STATUS[s].label}</option>)}
        </FilterSelect>
      </Toolbar>
      {error && <p className="mb-4 text-sm text-danger">{error}</p>}
      <DataTable
        colSpan={6}
        data={data}
        loading={loading}
        empty="Chưa có tin nhắn nào."
        onPage={(page) => setQ((s) => ({ ...s, page }))}
        head={<>
          <th className={th}>Người gửi</th>
          <th className={th}>Liên hệ</th>
          <th className={th}>Nội dung</th>
          <th className={th}>Trạng thái</th>
          <th className={th}>Ngày gửi</th>
          <th className={`${th} text-right`}>Xem</th>
        </>}
        rows={(items) => items.map((m) => (
          <tr key={m.id} className={`border-b border-rim/50 transition-colors hover:bg-surface-hi ${m.messageStatus === "New" ? "font-medium" : ""}`}>
            <td className={td}>
              <p className="text-chalk">{m.fullName}</p>
              {m.company && <p className="text-xs text-dim">{m.company}</p>}
            </td>
            <td className={`${td} text-xs text-mist`}>
              <p>{m.email}</p>
              {m.phone && <p>{m.phone}</p>}
            </td>
            <td className={`${td} max-w-sm text-xs text-mist`}><p className="line-clamp-2">{m.message || "—"}</p></td>
            <td className={td}><StatusTag s={m.messageStatus} /></td>
            <td className={`${td} text-xs text-dim`}>{formatDate(m.createdDate)}</td>
            <td className={td}>
              <div className="flex justify-end">
                {can(P.contacts.get) && <IconButton title="Xem chi tiết" onClick={() => setOpenId(m.id)}><Eye className="h-3 w-3" /></IconButton>}
              </div>
            </td>
          </tr>
        ))}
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
    <Modal title="Chi tiết tin nhắn" onClose={onClose}>
      {error ? <p className="text-sm text-danger">{error}</p> : !data ? <p className="text-sm text-dim">Đang tải…</p> : (
        <ContactBody m={data}>
          {can(P.contacts.status) && (
            <div className="flex flex-wrap gap-2 border-t border-rim pt-4">
              {(Object.keys(STATUS) as ContactMessageStatus[]).filter((s) => s !== data.messageStatus).map((s) => (
                <Button key={s} size="sm" variant={s === "Handled" ? "primary" : "secondary"} loading={saving === s} onClick={() => setStatus(s)}>
                  Đánh dấu {STATUS[s].label.toLowerCase()}
                </Button>
              ))}
            </div>
          )}
        </ContactBody>
      )}
    </Modal>
  );
}

function ContactBody({ m, children }: { m: ContactMessage; children: React.ReactNode }) {
  const row = (label: string, value: React.ReactNode) => (
    <div className="grid grid-cols-[110px_1fr] gap-2 text-sm"><dt className="text-dim">{label}</dt><dd className="break-words text-chalk">{value || "—"}</dd></div>
  );
  return (
    <div className="space-y-4">
      <dl className="space-y-2">
        {row("Trạng thái", <StatusTag s={m.messageStatus} />)}
        {row("Họ tên", m.fullName)}
        {row("Email", <a href={`mailto:${m.email}`} className="text-gold hover:text-gold-hi">{m.email}</a>)}
        {row("Điện thoại", m.phone && <a href={`tel:${m.phone}`} className="text-gold hover:text-gold-hi">{m.phone}</a>)}
        {row("Công ty", m.company)}
        {row("Trang gửi", m.sourcePage)}
        {row("Ngày gửi", formatDate(m.createdDate))}
      </dl>
      <div className="whitespace-pre-wrap border border-rim bg-void p-4 text-sm text-mist">{m.message || "(không có nội dung)"}</div>
      {children}
    </div>
  );
}
