"use client";

import { useState } from "react";
import toast from "react-hot-toast";
import { Button } from "@/components/ui/button";
import { AdminPage, Checkbox, Panel, RequirePermission, formatDate } from "@/components/admin/admin-ui";
import { useApi } from "@/components/admin/use-api";
import { P, useCan } from "@/lib/permissions";
import { apiErrorText, extractErrorMessage } from "@/lib/error";
import { systemSettingsAdmin } from "@/services/content-admin.service";
import type { AdminSystemSettings } from "@/types/admin-content";

export default function SystemSettingsPage() {
  return (
    <RequirePermission code={P.systemSettings.get}>
      <SystemSettingsForm />
    </RequirePermission>
  );
}

function SystemSettingsForm() {
  const can = useCan();
  const canEdit = can(P.systemSettings.update);
  const { data, loading, error, reload } = useApi<AdminSystemSettings>("system-settings", () => systemSettingsAdmin.get());
  /** Unsaved choice; null = show what is stored. */
  const [draft, setDraft] = useState<boolean | null>(null);
  const [saving, setSaving] = useState(false);
  const autoPublish = draft ?? data?.facebookAutoPublish ?? false;

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canEdit) return;
    setSaving(true);
    try {
      const r = await systemSettingsAdmin.update({ facebookAutoPublish: autoPublish });
      if (!r.success) return toast.error(apiErrorText(r));
      toast.success("Đã lưu cấu hình hệ thống");
      setDraft(null);
      reload();
    } catch (err) {
      toast.error(extractErrorMessage(err));
    } finally { setSaving(false); }
  };

  return (
    <AdminPage title="Cấu hình hệ thống" subtitle="Hệ thống">
      {error && <p className="mb-4 text-sm text-danger">{error}</p>}
      {loading && !data ? (
        <p className="text-sm text-dim">Đang tải cấu hình…</p>
      ) : (
        <form onSubmit={submit} className="max-w-3xl space-y-6">
          <Panel title="Bài viết từ Facebook">
            <Checkbox
              label="Tự động phát hành tin tức tạo từ bài đăng trên fanpage"
              checked={autoPublish}
              onChange={setDraft}
              disabled={!canEdit}
              hint={autoPublish
                ? "Tin tức hiện lên website ngay khi được tạo. Bài chỉ có ảnh hoặc video (không có chữ) vẫn lưu nháp để đặt tiêu đề."
                : "Tin tức được lưu ở trạng thái nháp, quản trị viên xem lại rồi phát hành trong mục Bài viết."}
            />
            <p className="text-xs text-dim">
              Áp dụng cho các bài được tạo tin từ lúc lưu, kể cả bài đang chờ hoặc đang thử lại. Tin đã tạo trước đó giữ nguyên trạng thái.
            </p>
          </Panel>
          {data?.updatedDate && <p className="text-xs text-dim">Cập nhật lần cuối: {formatDate(data.updatedDate)}</p>}
          {canEdit && (
            <Button type="submit" loading={saving} disabled={data?.facebookAutoPublish === autoPublish}>Lưu cấu hình</Button>
          )}
        </form>
      )}
    </AdminPage>
  );
}
