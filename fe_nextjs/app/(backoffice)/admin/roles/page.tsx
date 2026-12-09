"use client";

import { useState } from "react";
import Link from "next/link";
import toast from "react-hot-toast";
import { Eye, Lock, Pencil, Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  AdminPage, DataTable, IconButton, RequirePermission, SearchBox, Toolbar, td, th, useConfirm,
} from "@/components/admin/admin-ui";
import { useApi } from "@/components/admin/use-api";
import { P, useCan } from "@/lib/permissions";
import { apiErrorText, extractErrorMessage } from "@/lib/error";
import { roleService } from "@/services/role.service";

export default function RolesPage() {
  return (
    <RequirePermission code={P.roles.list}>
      <RoleList />
    </RequirePermission>
  );
}

function RoleList() {
  const can = useCan();
  const [dialog, confirm] = useConfirm();
  const [keyword, setKeyword] = useState("");
  const [q, setQ] = useState({ keyword: "", page: 1 });
  const { data, loading, error, reload } = useApi(JSON.stringify(q), () =>
    roleService.getAll({ keyword: q.keyword || undefined, page: q.page, pageSize: 20 }));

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
      <Toolbar>
        <SearchBox value={keyword} onChange={setKeyword} onSubmit={() => setQ({ keyword: keyword.trim(), page: 1 })} placeholder="Tìm vai trò…" />
      </Toolbar>
      <p className="mb-4 text-xs text-dim">Vai trò quản trị viên luôn có toàn quyền và không thể sửa. Quyền của các vai trò khác được chỉnh trong trang chi tiết vai trò.</p>
      {error && <p className="mb-4 text-sm text-danger">{error}</p>}
      <DataTable
        colSpan={5}
        data={data}
        loading={loading}
        empty="Không có vai trò nào."
        onPage={(page) => setQ((s) => ({ ...s, page }))}
        head={<>
          <th className={th}>Tên vai trò</th>
          <th className={th}>Mô tả</th>
          <th className={`${th} text-right`}>Số quyền</th>
          <th className={`${th} text-right`}>Người dùng</th>
          <th className={`${th} text-right`}>Thao tác</th>
        </>}
        rows={(items) => items.map((r) => (
          <tr key={r.id} className="border-b border-rim/50 transition-colors hover:bg-surface-hi">
            <td className={td}>
              <span className="font-medium text-chalk" style={{ fontFamily: "var(--font-jetbrains)" }}>{r.name}</span>
              {r.isLocked && <span className="ml-2 inline-flex items-center gap-1 text-[10px] uppercase tracking-widest text-gold"><Lock className="h-3 w-3" aria-hidden />Hệ thống</span>}
            </td>
            <td className={`${td} text-mist`}>{r.description || <span className="text-ash">—</span>}</td>
            <td className={`${td} text-right text-xs text-mist`}>{r.permissionCount}</td>
            <td className={`${td} text-right text-xs text-mist`}>
              {can(P.users.list) && r.userCount > 0
                ? <Link href={`/admin/users/?roleId=${r.id}`} className="underline decoration-rim-hi underline-offset-4 hover:text-chalk" title="Xem người dùng có vai trò này">{r.userCount}</Link>
                : r.userCount}
            </td>
            <td className={td}>
              <div className="flex justify-end gap-1">
                {can(P.roles.get) && (() => {
                  const edit = !r.isLocked && (can(P.roles.update) || can(P.roles.setPermissions));
                  const title = edit ? "Sửa / phân quyền" : "Xem";
                  return (
                    <Link href={`/admin/roles/${r.id}/edit/`} title={title} aria-label={`${title} ${r.name}`}
                      className="flex h-7 w-7 items-center justify-center border border-rim text-dim hover:border-rim-hi hover:text-chalk">
                      {edit ? <Pencil className="h-3 w-3" /> : <Eye className="h-3 w-3" />}
                    </Link>
                  );
                })()}
                {can(P.roles.delete) && !r.isLocked && (
                  <IconButton title={r.userCount > 0 ? "Không thể xóa: vai trò đang được gán cho người dùng" : "Xóa"} danger
                    disabled={r.userCount > 0} onClick={() => remove(r.id, r.name)}><Trash2 className="h-3 w-3" /></IconButton>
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
