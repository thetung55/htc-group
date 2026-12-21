"use client";

import Link from "next/link";
import toast from "react-hot-toast";
import { Lock, Pencil, Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { AdminPage, IconButton, RequirePermission, useConfirm } from "@/components/admin/admin-ui";
import { IconLink, ListTable, toQuery, useListState, type Column } from "@/components/admin/list-table";
import { useApi } from "@/components/admin/use-api";
import { P, useCan } from "@/lib/permissions";
import { apiErrorText, extractErrorMessage } from "@/lib/error";
import { roleService, type RoleSearchParams } from "@/services/role.service";
import type { Role } from "@/types/role";

export default function RolesPage() {
  return (
    <RequirePermission code={P.roles.list}>
      <RoleList />
    </RequirePermission>
  );
}

function RoleList() {
  const can = useCan();
  const canView = can(P.roles.get);
  const [dialog, confirm] = useConfirm();
  const list = useListState();
  const query = toQuery<RoleSearchParams>(list);
  const { data, loading, error, reload } = useApi(JSON.stringify(query), () => roleService.getAll(query));

  const columns: Column<Role>[] = [
    {
      key: "Name", header: "Tên vai trò", sortable: true, className: "",
      filters: [{ key: "name", label: "Tên vai trò", type: "text" }],
      cell: (r) => {
        const name = <span className="font-medium text-chalk" style={{ fontFamily: "var(--font-jetbrains)" }}>{r.name}</span>;
        return <>
          {canView ? <Link href={`/admin/roles/${r.id}/view/`} className="hover:underline">{name}</Link> : name}
          {r.isLocked && <span className="ml-2 inline-flex items-center gap-1 text-[10px] uppercase tracking-widest text-gold"><Lock className="h-3 w-3" aria-hidden />Hệ thống</span>}
        </>;
      },
    },
    {
      key: "Description", header: "Mô tả", sortable: true, className: "text-mist", cell: (r) => r.description || "—",
      filters: [{ key: "description", label: "Mô tả", type: "text" }],
    },
    { key: "PermissionCount", header: "Số quyền", align: "right", sortable: true, cell: (r) => r.permissionCount },
    {
      key: "UserCount", header: "Người dùng", align: "right", sortable: true,
      cell: (r) => (can(P.users.list) && r.userCount > 0
        ? <Link href={`/admin/users/?roleId=${r.id}`} className="underline decoration-rim-hi underline-offset-4 hover:text-chalk" title="Xem người dùng có vai trò này">{r.userCount}</Link>
        : r.userCount),
    },
  ];

  const remove = async (id: string, name: string) => {
    if (!(await confirm(`Xóa vai trò "${name}"?`))) return;
    try {
      const r = await roleService.delete(id);
      if (!r.success) return toast.error(apiErrorText(r));
      toast.success(r.message || "Đã xóa vai trò.");
      reload();
    } catch (e) { toast.error(extractErrorMessage(e)); }
  };

  return (
    <AdminPage title="Vai trò" subtitle="Hệ thống"
      actions={can(P.roles.create) && (
        <Link href="/admin/roles/create/"><Button size="sm"><Plus className="h-3.5 w-3.5" /> Thêm vai trò</Button></Link>
      )}>
      <p className="mb-4 text-xs text-dim">Vai trò quản trị viên luôn có toàn quyền và không thể sửa. Quyền của các vai trò khác được chỉnh trong trang sửa vai trò.</p>
      <ListTable
        list={list}
        columns={columns}
        data={data}
        loading={loading}
        error={error}
        empty="Không có vai trò nào."
        searchPlaceholder="Tìm vai trò…"
        href={canView ? (r) => `/admin/roles/${r.id}/view/` : undefined}
        actions={(r) => <>
          {canView && !r.isLocked && (can(P.roles.update) || can(P.roles.setPermissions)) && (
            <IconLink href={`/admin/roles/${r.id}/edit/`} title={`Sửa / phân quyền ${r.name}`}><Pencil className="h-3.5 w-3.5" /></IconLink>
          )}
          {can(P.roles.delete) && !r.isLocked && (
            <IconButton title={r.userCount > 0 ? "Không thể xóa: vai trò đang được gán cho người dùng" : "Xóa"} danger
              disabled={r.userCount > 0} onClick={() => remove(r.id, r.name)}><Trash2 className="h-3.5 w-3.5" /></IconButton>
          )}
        </>}
      />
      {dialog}
    </AdminPage>
  );
}
