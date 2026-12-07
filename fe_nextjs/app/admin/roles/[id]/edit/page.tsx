"use client";

import { useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import toast from "react-hot-toast";
import { ArrowLeft, Lock } from "lucide-react";
import { permissionService, roleService } from "@/services/role.service";
import { refreshSession } from "@/lib/api";
import { apiErrorText, applyFieldErrors, extractErrorMessage } from "@/lib/error";
import { P, useCan } from "@/lib/permissions";
import { AdminPage, Panel, RequirePermission } from "@/components/admin/admin-ui";
import { PermissionMatrix } from "@/components/admin/permission-matrix";
import { useApi } from "@/components/admin/use-api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { FormCard, FormField, TextareaField } from "@/components/ui/form-card";
import { FormSkeleton } from "@/components/ui/skeleton";
import type { Role } from "@/types/role";

const schema = z.object({
  name: z.string().trim().min(1, "Vui lòng nhập tên vai trò").max(50, "Tối đa 50 ký tự"),
  description: z.string().max(500, "Tối đa 500 ký tự").optional(),
});

type FormData = z.infer<typeof schema>;
const FIELDS = Object.keys(schema.shape) as (keyof FormData)[];

/** View a role; edit its name/description (ROLES.UPDATE) and permissions (ROLES.SETPERMISSIONS). ADMIN is read-only. */
export default function EditRolePage() {
  return (
    <RequirePermission code={P.roles.get}>
      <EditRole />
    </RequirePermission>
  );
}

function EditRole() {
  const { id } = useParams<{ id: string }>();
  const { data, loading, error, reload } = useApi(`role:${id}`, () => roleService.getById(id));
  return (
    <AdminPage title={data?.name ?? "Vai trò"} subtitle="Vai trò">
      {error ? <p className="text-sm text-danger">{error}</p>
        : !data || data.id !== id ? (loading ? <div className="max-w-lg border border-rim bg-surface p-7"><FormSkeleton fields={2} /></div> : null)
        : (
          <div className="space-y-6">
            <RoleSummary role={data} />
            <RoleForm role={data} />
            <RolePermissions role={data} onSaved={reload} />
          </div>
        )}
    </AdminPage>
  );
}

function RoleSummary({ role }: { role: Role }) {
  const can = useCan();
  return (
    <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-sm text-mist">
      {role.isLocked && (
        <span className="flex items-center gap-1.5 text-gold"><Lock className="h-3.5 w-3.5" aria-hidden />Vai trò hệ thống: luôn có toàn quyền, không thể sửa hoặc xóa.</span>
      )}
      <span>{role.permissionCount} quyền</span>
      {can(P.users.list)
        ? <Link className="underline decoration-rim-hi underline-offset-4 hover:text-chalk" href={`/admin/users/?roleId=${role.id}`}>{role.userCount} người dùng</Link>
        : <span>{role.userCount} người dùng</span>}
    </div>
  );
}

function RoleForm({ role }: { role: Role }) {
  const router = useRouter();
  const can = useCan();
  const editable = can(P.roles.update) && !role.isLocked;
  const [saving, setSaving] = useState(false);
  const { register, handleSubmit, setError, formState: { errors } } = useForm<FormData>({
    resolver: zodResolver(schema),
    defaultValues: { name: role.name, description: role.description || "" },
  });

  const onSubmit = async (form: FormData) => {
    setSaving(true);
    try {
      const res = await roleService.update(role.id, form);
      if (!res.success) return toast.error(apiErrorText(res));
      toast.success(res.message || "Đã cập nhật vai trò.");
      router.push("/admin/roles/");
    } catch (e) {
      applyFieldErrors(e, FIELDS, setError);
      toast.error(extractErrorMessage(e));
    } finally {
      setSaving(false);
    }
  };

  return (
    <FormCard>
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-7" noValidate>
        <fieldset disabled={!editable} className="space-y-7">
          <FormField><Input label="Tên vai trò" error={errors.name?.message} {...register("name")} /></FormField>
          <FormField><TextareaField label="Mô tả" rows={3} error={errors.description?.message} {...register("description")} /></FormField>
        </fieldset>
        <FormField>
          <div className="flex items-center gap-3 pt-3">
            {editable && <Button type="submit" loading={saving}>Lưu thông tin</Button>}
            <Button type="button" variant="ghost" onClick={() => router.push("/admin/roles/")}><ArrowLeft className="h-3.5 w-3.5" />Quay lại</Button>
          </div>
        </FormField>
      </form>
    </FormCard>
  );
}

function RolePermissions({ role, onSaved }: { role: Role; onSaved: () => void }) {
  const can = useCan();
  const catalog = useApi(can(P.permissions.list) ? "permissions" : null, () => permissionService.getAll());
  const editable = can(P.roles.setPermissions) && !role.isLocked;
  const [picked, setPicked] = useState<string[]>(role.permissionIds ?? []);
  const [saving, setSaving] = useState(false);
  const dirty = [...picked].sort().join() !== [...(role.permissionIds ?? [])].sort().join();

  const save = async () => {
    setSaving(true);
    try {
      const r = await roleService.setPermissions(role.id, picked);
      if (!r.success) return toast.error(apiErrorText(r));
      toast.success(r.message || "Đã cập nhật quyền của vai trò.");
      // The admin may have changed a role they have: apply it to this session now.
      await refreshSession().catch(() => undefined);
      onSaved();
    } catch (e) {
      toast.error(extractErrorMessage(e));
    } finally {
      setSaving(false);
    }
  };

  if (!can(P.permissions.list)) {
    return <Panel title="Quyền"><p className="text-sm text-dim">Bạn không có quyền xem danh sách quyền.</p></Panel>;
  }
  return (
    <Panel title="Quyền">
      {catalog.error ? <p className="text-sm text-danger">{catalog.error}</p>
        : !catalog.data ? <p className="text-sm text-dim">Đang tải…</p>
        : <PermissionMatrix modules={catalog.data} value={picked} onChange={editable ? setPicked : undefined} readOnly={!editable} />}
      {editable && (
        <div className="flex flex-wrap items-center gap-3">
          <Button type="button" loading={saving} disabled={!dirty} onClick={save}>Lưu phân quyền</Button>
          {dirty && <Button type="button" variant="ghost" onClick={() => setPicked(role.permissionIds ?? [])}>Hoàn tác</Button>}
          <p className="text-xs text-dim">Người dùng có vai trò này nhận quyền mới khi phiên đăng nhập được làm mới (tối đa 15 phút) hoặc đăng nhập lại.</p>
        </div>
      )}
    </Panel>
  );
}
