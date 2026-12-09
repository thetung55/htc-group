"use client";

import { Suspense, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import toast from "react-hot-toast";
import { ChevronDown, ChevronUp, Pencil, Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  AdminPage, DataTable, FilterSelect, IconButton, RequirePermission, SearchBox, Toolbar, td, th, useConfirm,
} from "@/components/admin/admin-ui";
import { useApi } from "@/components/admin/use-api";
import { P, useCan } from "@/lib/permissions";
import { apiErrorText, extractErrorMessage } from "@/lib/error";
import { userService } from "@/services/user.service";
import { useAuthStore } from "@/stores/auth-store";

const GENDER: Record<string, string> = { Male: "Nam", Female: "Nữ", Other: "Khác" };

export default function UsersPage() {
  return (
    <RequirePermission code={P.users.list}>
      {/* useSearchParams (?roleId= from the roles list) */}
      <Suspense>
        <UserList />
      </Suspense>
    </RequirePermission>
  );
}

function UserList() {
  const can = useCan();
  const me = useAuthStore((s) => s.user?.id);
  const [dialog, confirm] = useConfirm();
  const [keyword, setKeyword] = useState("");
  const initialRole = useSearchParams().get("roleId") ?? "";
  const [q, setQ] = useState({ keyword: "", roleId: initialRole, page: 1, sortBy: "", sortDescending: false });
  const { data, loading, error, reload } = useApi(JSON.stringify(q), () =>
    userService.getAll({
      keyword: q.keyword || undefined, roleId: q.roleId || undefined, page: q.page, pageSize: 20,
      sortBy: q.sortBy || undefined, sortDescending: q.sortDescending,
    }));
  const roles = useApi(can(P.users.roles) ? "user-roles" : null, () => userService.getRoles());
  const roleName = (id: string) => roles.data?.find((r) => r.id === id)?.name ?? "?";

  const sort = (col: string) => setQ((s) => ({ ...s, page: 1, sortBy: col, sortDescending: s.sortBy === col ? !s.sortDescending : false }));
  const sortTh = (col: string, label: string) => (
    <th key={col} className={`${th} cursor-pointer select-none hover:text-mist`} onClick={() => sort(col)} aria-sort={q.sortBy === col ? (q.sortDescending ? "descending" : "ascending") : undefined}>
      {label}
      {q.sortBy === col ? (q.sortDescending ? <ChevronDown className="ml-1 inline h-3 w-3 text-gold" /> : <ChevronUp className="ml-1 inline h-3 w-3 text-gold" />) : <span className="ml-1 text-ash opacity-30">⇅</span>}
    </th>
  );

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
      <Toolbar>
        <SearchBox value={keyword} onChange={setKeyword} onSubmit={() => setQ((s) => ({ ...s, keyword: keyword.trim(), page: 1 }))} placeholder="Tìm theo tên, email…" />
        {roles.data && (
          <FilterSelect label="Lọc theo vai trò" value={q.roleId} onChange={(roleId) => setQ((s) => ({ ...s, roleId, page: 1 }))}>
            <option value="">Tất cả vai trò</option>
            {roles.data.map((r) => <option key={r.id} value={r.id}>{r.name}</option>)}
          </FilterSelect>
        )}
      </Toolbar>
      {error && <p className="mb-4 text-sm text-danger">{error}</p>}
      <DataTable
        colSpan={6}
        data={data}
        loading={loading}
        empty="Không có người dùng nào."
        onPage={(page) => setQ((s) => ({ ...s, page }))}
        head={<>
          {sortTh("UserName", "Tên đăng nhập")}
          {sortTh("Email", "Email")}
          {sortTh("FullName", "Họ tên")}
          <th className={th}>Giới tính</th>
          <th className={th}>Vai trò</th>
          <th className={`${th} text-right`}>Thao tác</th>
        </>}
        rows={(items) => items.map((u) => (
          <tr key={u.id} className="border-b border-rim/50 transition-colors hover:bg-surface-hi">
            <td className={td}>
              <span className="font-medium text-chalk" style={{ fontFamily: "var(--font-jetbrains)" }}>{u.userName}</span>
              {u.id === me && <span className="ml-2 text-[10px] uppercase tracking-widest text-gold">(bạn)</span>}
            </td>
            <td className={`${td} text-mist`}>{u.email}</td>
            <td className={`${td} text-dim`}>{u.fullName || <span className="text-ash">—</span>}</td>
            <td className={`${td} text-xs text-mist`}>{u.gender ? GENDER[u.gender] ?? u.gender : <span className="text-ash">—</span>}</td>
            <td className={td}>
              <div className="flex flex-wrap gap-1">
                {roles.data && u.roleIds?.length ? u.roleIds.map((r) => (
                  <span key={r} className="border border-rim-hi px-2 py-0.5 text-[10px] uppercase tracking-widest text-mist">{roleName(r)}</span>
                )) : <span className="text-xs text-ash">{u.roleIds?.length ? `${u.roleIds.length} vai trò` : "Chưa có"}</span>}
              </div>
            </td>
            <td className={td}>
              <div className="flex justify-end gap-1">
                {can(P.users.get) && can(P.users.update) && (
                  <Link href={`/admin/users/${u.id}/edit/`} title="Sửa" aria-label="Sửa"
                    className="flex h-7 w-7 items-center justify-center border border-rim text-dim hover:border-rim-hi hover:text-chalk">
                    <Pencil className="h-3 w-3" />
                  </Link>
                )}
                {can(P.users.delete) && u.id !== me && (
                  <IconButton title="Xóa" danger onClick={() => remove(u.id, u.userName)}><Trash2 className="h-3 w-3" /></IconButton>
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
