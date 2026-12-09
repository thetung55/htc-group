"use client";

import { useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import toast from "react-hot-toast";
import { ArrowLeft } from "lucide-react";
import { userService } from "@/services/user.service";
import { permissionService } from "@/services/role.service";
import { refreshSession } from "@/lib/api";
import { toUpdateUserRequest } from "@/lib/profile-form";
import { apiErrorText, applyFieldErrors, extractErrorMessage } from "@/lib/error";
import { P, useCan } from "@/lib/permissions";
import { useAuthStore } from "@/stores/auth-store";
import { AdminPage, Checkbox, Panel, RequirePermission } from "@/components/admin/admin-ui";
import { useApi } from "@/components/admin/use-api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { FormCard, FormField, SelectField } from "@/components/ui/form-card";
import { FormSkeleton } from "@/components/ui/skeleton";
import type { User } from "@/types/user";

const schema = z.object({
  fullName: z.string().optional(),
  phoneNumber: z.string().optional(),
  gender: z.string().optional(),
  dateOfBirth: z.string().optional(),
  address: z.string().optional(),
  avatarUrl: z.string().optional(),
});

type FormData = z.infer<typeof schema>;
const FIELDS = Object.keys(schema.shape) as (keyof FormData)[];

export default function EditUserPage() {
  return (
    <RequirePermission code={P.users.update}>
      <EditUser />
    </RequirePermission>
  );
}

function EditUser() {
  const { id } = useParams<{ id: string }>();
  const can = useCan();
  const { data, loading, error, reload } = useApi(`user:${id}`, () => userService.getById(id));

  return (
    <AdminPage title={data?.userName ?? "Sửa người dùng"} subtitle="Sửa người dùng">
      {error ? <p className="text-sm text-danger">{error}</p>
        : !data || data.id !== id ? (loading ? <div className="max-w-lg border border-rim bg-surface p-7"><FormSkeleton fields={5} /></div> : null)
        : (
          <div className="flex flex-wrap items-start gap-6">
            <ProfileForm key={JSON.stringify(data)} user={data} />
            {can(P.users.roles) && can(P.users.setRoles) && <RolesPanel key={data.roleIds.join(",")} user={data} onSaved={reload} />}
          </div>
        )}
    </AdminPage>
  );
}

function ProfileForm({ user }: { user: User }) {
  const router = useRouter();
  const [saving, setSaving] = useState(false);
  const { register, handleSubmit, setError, formState: { errors } } = useForm<FormData>({
    resolver: zodResolver(schema),
    defaultValues: {
      fullName: user.fullName || "",
      phoneNumber: user.phoneNumber || "",
      gender: user.gender || "",
      dateOfBirth: user.dateOfBirth?.slice(0, 10) || "",
      address: user.address || "",
      avatarUrl: user.avatarUrl || "",
    },
  });

  const onSubmit = async (form: FormData) => {
    setSaving(true);
    try {
      // Empty inputs are sent as "not set" ("" is rejected); the avatar is not on this form, keep it.
      const res = await userService.update(user.id, toUpdateUserRequest(form, { avatarUrl: user.avatarUrl }));
      if (!res.success) return toast.error(apiErrorText(res));
      toast.success("Đã lưu thông tin người dùng");
      router.push("/admin/users/");
    } catch (e) {
      applyFieldErrors(e, FIELDS, setError);
      toast.error(extractErrorMessage(e));
    } finally {
      setSaving(false);
    }
  };

  return (
    <FormCard>
      <p className="mb-6 text-xs text-dim">{user.email}</p>
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-7">
        <FormField><Input label="Họ tên" error={errors.fullName?.message} {...register("fullName")} /></FormField>
        <FormField><Input label="Số điện thoại" error={errors.phoneNumber?.message} {...register("phoneNumber")} /></FormField>
        <FormField>
          <SelectField label="Giới tính" error={errors.gender?.message} {...register("gender")}>
            <option value="" className="bg-surface">— Chọn —</option>
            <option value="Male" className="bg-surface">Nam</option>
            <option value="Female" className="bg-surface">Nữ</option>
            <option value="Other" className="bg-surface">Khác</option>
          </SelectField>
        </FormField>
        <FormField><Input label="Ngày sinh" type="date" error={errors.dateOfBirth?.message} {...register("dateOfBirth")} /></FormField>
        <FormField><Input label="Địa chỉ" error={errors.address?.message} {...register("address")} /></FormField>
        <FormField>
          <div className="flex items-center gap-3 pt-3">
            <Button type="submit" loading={saving}>Lưu thay đổi</Button>
            <Button type="button" variant="ghost" onClick={() => router.push("/admin/users/")}>
              <ArrowLeft className="h-3.5 w-3.5" />Hủy
            </Button>
          </div>
        </FormField>
      </form>
    </FormCard>
  );
}

/** Replaces the user's roles (PUT /api/users/{id}/roles). At least one role. Shows the resulting permissions. */
function RolesPanel({ user, onSaved }: { user: User; onSaved: () => void }) {
  const can = useCan();
  const me = useAuthStore((s) => s.user?.id);
  const roles = useApi("user-roles", () => userService.getRoles());
  const catalog = useApi(can(P.permissions.list) ? "permissions" : null, () => permissionService.getAll());
  const [picked, setPicked] = useState<string[]>(user.roleIds ?? []);
  const [saving, setSaving] = useState(false);
  const dirty = [...picked].sort().join() !== [...(user.roleIds ?? [])].sort().join();

  const save = async () => {
    if (picked.length === 0) return toast.error("Người dùng phải có ít nhất một vai trò.");
    setSaving(true);
    try {
      const r = await userService.setRoles(user.id, picked);
      if (!r.success) return toast.error(apiErrorText(r));
      toast.success(r.message || "Đã cập nhật vai trò.");
      // Own roles changed: apply the new permissions to this session now.
      if (user.id === me) await refreshSession().catch(() => undefined);
      onSaved();
    } catch (e) {
      toast.error(extractErrorMessage(e));
    } finally {
      setSaving(false);
    }
  };

  const pickedRoles = (roles.data ?? []).filter((r) => picked.includes(r.id));
  const fullAccess = pickedRoles.some((r) => r.isLocked);
  const permissionIds = new Set(pickedRoles.flatMap((r) => r.permissionIds ?? []));
  const preview = (catalog.data ?? [])
    .map((m) => ({ name: m.name, actions: m.permissions.filter((p) => permissionIds.has(p.id)).map((p) => p.name) }))
    .filter((m) => m.actions.length > 0);

  return (
    <Panel title="Vai trò" className="w-full max-w-sm">
      {roles.error ? <p className="text-sm text-danger">{roles.error}</p> : !roles.data ? <p className="text-sm text-dim">Đang tải…</p> : (
        <div className="space-y-3">
          {roles.data.map((r) => (
            <Checkbox key={r.id} label={r.name} hint={r.isLocked ? "Toàn quyền" : r.description}
              checked={picked.includes(r.id)}
              onChange={(on) => setPicked((p) => (on ? [...p, r.id] : p.filter((x) => x !== r.id)))} />
          ))}
        </div>
      )}
      {roles.data && (
        <div className="border-t border-rim pt-4" aria-live="polite">
          <p className="mb-2 text-[10px] font-semibold uppercase tracking-[0.15em] text-dim">
            Quyền sau khi lưu {fullAccess ? "" : `(${permissionIds.size})`}
          </p>
          {fullAccess ? <p className="text-sm text-gold">Toàn quyền (vai trò quản trị viên).</p>
            : permissionIds.size === 0 ? <p className="text-sm text-ash">Không có quyền nào.</p>
            : !can(P.permissions.list) ? <p className="text-sm text-mist">{permissionIds.size} quyền.</p>
            : !catalog.data ? <p className="text-sm text-dim">Đang tải…</p>
            : (
              <ul className="space-y-1.5 text-xs">
                {preview.map((m) => (
                  <li key={m.name}><span className="text-chalk">{m.name}:</span> <span className="text-mist">{m.actions.join(", ")}</span></li>
                ))}
              </ul>
            )}
        </div>
      )}
      <p className="text-xs text-dim">Quyền mới có hiệu lực khi phiên đăng nhập của người dùng được làm mới (tối đa 15 phút) hoặc đăng nhập lại.</p>
      <Button type="button" size="sm" loading={saving} disabled={!dirty || picked.length === 0} onClick={save}>Lưu vai trò</Button>
    </Panel>
  );
}
