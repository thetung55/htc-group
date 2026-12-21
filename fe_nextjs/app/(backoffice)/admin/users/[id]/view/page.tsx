"use client";

import { useParams } from "next/navigation";
import { Panel, RequirePermission, formatDate } from "@/components/admin/admin-ui";
import { DetailFields, DetailImage, DetailPage } from "@/components/admin/detail-view";
import { useApi } from "@/components/admin/use-api";
import { genderLabel } from "@/lib/gender";
import { P, useCan } from "@/lib/permissions";
import { userService } from "@/services/user.service";

export default function ViewUserPage() {
  return (
    <RequirePermission code={P.users.get}>
      <ViewUser />
    </RequirePermission>
  );
}

function ViewUser() {
  const { id } = useParams<{ id: string }>();
  const can = useCan();
  const state = useApi(`user:${id}`, () => userService.getById(id));
  const roles = useApi(can(P.users.roles) ? "user-roles" : null, () => userService.getRoles());
  return (
    <DetailPage
      id={id}
      state={state}
      title={(u) => u.fullName || u.userName}
      subtitle="Chi tiết người dùng"
      backHref="/admin/users/"
      editHref={can(P.users.update) ? `/admin/users/${id}/edit/` : undefined}
    >
      {(u) => (
        <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_380px]">
          <Panel title="Thông tin">
            <DetailFields fields={[
              ["Tên đăng nhập", u.userName],
              ["Email", <a key="email" href={`mailto:${u.email}`} className="text-gold hover:text-gold-hi">{u.email}</a>],
              ["Họ tên", u.fullName],
              ["Số điện thoại", u.phoneNumber && <a href={`tel:${u.phoneNumber}`} className="text-gold hover:text-gold-hi">{u.phoneNumber}</a>],
              ["Giới tính", genderLabel(u.gender)],
              ["Ngày sinh", u.dateOfBirth?.slice(0, 10).split("-").reverse().join("/")],
              ["Địa chỉ", u.address],
              ["Ngày tạo", formatDate(u.createdDate)],
              ["Cập nhật lần cuối", formatDate(u.updatedDate)],
            ]} />
          </Panel>
          <div className="space-y-6">
            <Panel title="Ảnh đại diện"><DetailImage src={u.avatarUrl} alt={u.userName} /></Panel>
            <Panel title="Vai trò">
              {!u.roleIds?.length ? <p className="text-sm text-dim">Chưa có vai trò.</p>
                : !roles.data ? <p className="text-sm text-dim">{u.roleIds.length} vai trò</p>
                : <DetailFields fields={roles.data.filter((r) => u.roleIds.includes(r.id)).map((r) => [r.name, r.description])} />}
            </Panel>
          </div>
        </div>
      )}
    </DetailPage>
  );
}
