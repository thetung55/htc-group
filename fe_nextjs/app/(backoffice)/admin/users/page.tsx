"use client";

import Link from "next/link";
import toast from "react-hot-toast";
import { Pencil, Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { AdminPage, IconButton, RequirePermission, useConfirm } from "@/components/admin/admin-ui";
import { IconLink, ListTable, toQuery, useListState, type Column } from "@/components/admin/list-table";
import { useApi } from "@/components/admin/use-api";
import { P, useCan } from "@/lib/permissions";
import { apiErrorText, extractErrorMessage } from "@/lib/error";
import { GENDERS, genderLabel } from "@/lib/gender";
import { userService, type UserSearchParams } from "@/services/user.service";
import { useAuthStore } from "@/stores/auth-store";
import type { User } from "@/types/user";

export default function UsersPage() {
  return (
    <RequirePermission code={P.users.list}>
      <UserList />
    </RequirePermission>
  );
}

function UserList() {
  const can = useCan();
  const canView = can(P.users.get);
  const me = useAuthStore((s) => s.user?.id);
  const [dialog, confirm] = useConfirm();
  const list = useListState(); // reads ?roleId= from the roles list
  const query = toQuery<UserSearchParams>(list);
  const { data, loading, error, reload } = useApi(JSON.stringify(query), () => userService.getAll(query));
  const roles = useApi(can(P.users.roles) ? "user-roles" : null, () => userService.getRoles());
  const roleName = (id: string) => roles.data?.find((r) => r.id === id)?.name ?? "?";

  const columns: Column<User>[] = [
    {
      key: "UserName", header: "Tên đăng nhập", sortable: true, className: "",
      filters: [{ key: "userName", label: "Tên đăng nhập", type: "text" }],
      cell: (u) => {
        const name = <span className="font-medium text-chalk" style={{ fontFamily: "var(--font-jetbrains)" }}>{u.userName}</span>;
        return <>
          {canView ? <Link href={`/admin/users/${u.id}/view/`} className="hover:underline">{name}</Link> : name}
          {u.id === me && <span className="ml-2 text-[10px] uppercase tracking-widest text-gold">(bạn)</span>}
        </>;
      },
    },
    { key: "Email", header: "Email", sortable: true, className: "text-mist", cell: (u) => u.email, filters: [{ key: "email", label: "Email", type: "text" }] },
    {
      key: "FullName", header: "Họ tên", sortable: true, className: "text-dim", cell: (u) => u.fullName || "—",
      filters: [{ key: "fullName", label: "Họ tên", type: "text" }],
    },
    {
      key: "Gender", header: "Giới tính", sortable: true, cell: (u) => genderLabel(u.gender) ?? "—",
      filters: [{ key: "gender", label: "Giới tính", type: "select", options: GENDERS }],
    },
    {
      key: "roles", header: "Vai trò",
      cell: (u) => (
        <div className="flex flex-wrap gap-1">
          {roles.data && u.roleIds?.length ? u.roleIds.map((r) => (
            <span key={r} className="border border-rim-hi px-2 py-0.5 text-[10px] uppercase tracking-widest text-mist">{roleName(r)}</span>
          )) : <span className="text-ash">{u.roleIds?.length ? `${u.roleIds.length} vai trò` : "Chưa có"}</span>}
        </div>
      ),
      filters: roles.data || list.filters.roleId
        ? [{ key: "roleId", label: "Vai trò", type: "select", options: (roles.data ?? []).map((r) => ({ value: r.id, label: r.name })) }]
        : undefined,
    },
  ];

  const remove = async (id: string, userName: string) => {
    if (!(await confirm(`Xóa người dùng "${userName}"?`))) return;
    try {
      const r = await userService.delete(id);
      if (!r.success) return toast.error(apiErrorText(r));
      toast.success(r.message || "Đã xóa người dùng.");
      reload();
    } catch (e) { toast.error(extractErrorMessage(e)); }
  };

  return (
    <AdminPage title="Người dùng" subtitle="Hệ thống"
      actions={can(P.users.create) && (
        <Link href="/admin/users/create/"><Button size="sm"><Plus className="h-3.5 w-3.5" /> Thêm người dùng</Button></Link>
      )}>
      <ListTable
        list={list}
        columns={columns}
        data={data}
        loading={loading}
        error={error}
        empty="Không có người dùng nào."
        searchPlaceholder="Tìm theo tên, email…"
        href={canView ? (u) => `/admin/users/${u.id}/view/` : undefined}
        actions={(u) => <>
          {canView && can(P.users.update) && (
            <IconLink href={`/admin/users/${u.id}/edit/`} title="Sửa"><Pencil className="h-3.5 w-3.5" /></IconLink>
          )}
          {can(P.users.delete) && u.id !== me && (
            <IconButton title="Xóa" danger onClick={() => remove(u.id, u.userName)}><Trash2 className="h-3.5 w-3.5" /></IconButton>
          )}
        </>}
      />
      {dialog}
    </AdminPage>
  );
}
