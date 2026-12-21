"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { Panel, RequirePermission, formatDate } from "@/components/admin/admin-ui";
import { DetailFields, DetailPage } from "@/components/admin/detail-view";
import { PermissionMatrix } from "@/components/admin/permission-matrix";
import { useApi } from "@/components/admin/use-api";
import { P, useCan } from "@/lib/permissions";
import { permissionService, roleService } from "@/services/role.service";

export default function ViewRolePage() {
  return (
    <RequirePermission code={P.roles.get}>
      <ViewRole />
    </RequirePermission>
  );
}

function ViewRole() {
  const { id } = useParams<{ id: string }>();
  const can = useCan();
  const state = useApi(`role:${id}`, () => roleService.getById(id));
  const catalog = useApi(can(P.permissions.list) ? "permissions" : null, () => permissionService.getAll());
  const canEdit = state.data?.isLocked === false && (can(P.roles.update) || can(P.roles.setPermissions));
  return (
    <DetailPage
      id={id}
      state={state}
      title={(r) => r.name}
      subtitle="Chi tiết vai trò"
      backHref="/admin/roles/"
      editHref={canEdit ? `/admin/roles/${id}/edit/` : undefined}
    >
      {(r) => (
        <div className="space-y-6">
          <Panel title="Thông tin">
            <DetailFields fields={[
              ["Tên vai trò", r.name],
              ["Mô tả", r.description],
              ["Loại", r.isLocked ? "Vai trò hệ thống (luôn có toàn quyền, không thể sửa)" : "Vai trò tự tạo"],
              ["Số quyền", r.permissionCount],
              ["Người dùng", can(P.users.list) && r.userCount > 0
                ? <Link href={`/admin/users/?roleId=${r.id}`} className="text-gold hover:text-gold-hi">{r.userCount} người dùng</Link>
                : `${r.userCount} người dùng`],
              ["Ngày tạo", formatDate(r.createdDate)],
              ["Cập nhật lần cuối", formatDate(r.updatedDate)],
            ]} />
          </Panel>
          {can(P.permissions.list) && (
            <Panel title="Quyền">
              {catalog.error ? <p className="text-sm text-danger">{catalog.error}</p>
                : !catalog.data ? <p className="text-sm text-dim">Đang tải…</p>
                : <PermissionMatrix modules={catalog.data} value={r.permissionIds ?? []} readOnly />}
            </Panel>
          )}
        </div>
      )}
    </DetailPage>
  );
}
