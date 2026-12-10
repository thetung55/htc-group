"use client";

import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import toast from "react-hot-toast";
import { authService } from "@/services/auth.service";
import { useAuthStore } from "@/stores/auth-store";
import { apiErrorText, applyFieldErrors, extractErrorMessage } from "@/lib/error";
import { setAuthCookie } from "@/lib/auth-cookie";
import { newPasswordSchema } from "@/lib/password";
import { toUpdateUserRequest } from "@/lib/profile-form";
import { AdminPage, Panel } from "@/components/admin/admin-ui";
import { useApi } from "@/components/admin/use-api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { FormCard, FormField, SelectField } from "@/components/ui/form-card";
import { FormSkeleton } from "@/components/ui/skeleton";
import type { User } from "@/types/user";

/** Own account: profile and password. Every signed-in user can open it (no permission needed). */
export default function ProfilePage() {
  const { data, loading, error, reload } = useApi("auth-profile", () => authService.getProfile());

  return (
    <AdminPage title="Tài khoản của tôi" subtitle="Hồ sơ cá nhân">
      {error ? <p className="text-sm text-danger">{error}</p>
        : !data ? (loading ? <div className="max-w-lg rounded-xl border border-rim bg-surface p-7"><FormSkeleton fields={5} /></div> : null)
        : (
          <div className="flex flex-wrap items-start gap-6">
            <ProfileForm key={JSON.stringify(data)} user={data} onSaved={reload} />
            <ChangePasswordPanel />
          </div>
        )}
    </AdminPage>
  );
}

// ============================== PROFILE ==============================

const profileSchema = z.object({
  fullName: z.string().max(200, "Tối đa 200 ký tự").optional(),
  phoneNumber: z
    .string()
    .trim()
    .refine((v) => v === "" || /^(0|\+84)[0-9]{9}$/.test(v), "Số điện thoại không đúng định dạng (0xxxxxxxxx hoặc +84xxxxxxxxx)")
    .optional(),
  gender: z.string().optional(),
  dateOfBirth: z.string().optional(),
  address: z.string().max(500, "Tối đa 500 ký tự").optional(),
});

type ProfileData = z.infer<typeof profileSchema>;
const PROFILE_FIELDS = Object.keys(profileSchema.shape) as (keyof ProfileData)[];

function ProfileForm({ user, onSaved }: { user: User; onSaved: () => void }) {
  const [saving, setSaving] = useState(false);
  const { register, handleSubmit, setError, formState: { errors, isDirty } } = useForm<ProfileData>({
    resolver: zodResolver(profileSchema),
    defaultValues: {
      fullName: user.fullName || "",
      phoneNumber: user.phoneNumber || "",
      gender: user.gender || "",
      dateOfBirth: user.dateOfBirth?.slice(0, 10) || "",
      address: user.address || "",
    },
  });

  const onSubmit = async (form: ProfileData) => {
    setSaving(true);
    try {
      // The API replaces every field: keep the avatar the form does not show.
      const res = await authService.updateProfile(toUpdateUserRequest(form, { avatarUrl: user.avatarUrl }));
      if (!res.success) return toast.error(apiErrorText(res));
      toast.success(res.message || "Đã cập nhật thông tin cá nhân");
      onSaved();
    } catch (e) {
      applyFieldErrors(e, PROFILE_FIELDS, setError);
      toast.error(extractErrorMessage(e));
    } finally {
      setSaving(false);
    }
  };

  return (
    <FormCard className="w-full">
      <div className="mb-6 space-y-1">
        <p className="text-sm text-chalk">{user.userName}</p>
        <p className="text-xs text-dim">{user.email}</p>
      </div>
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-7" noValidate>
        <FormField><Input label="Họ tên" autoComplete="name" error={errors.fullName?.message} {...register("fullName")} /></FormField>
        <FormField><Input label="Số điện thoại" type="tel" autoComplete="tel" error={errors.phoneNumber?.message} {...register("phoneNumber")} /></FormField>
        <FormField>
          <SelectField label="Giới tính" error={errors.gender?.message} {...register("gender")}>
            <option value="" className="bg-surface">— Chọn —</option>
            <option value="Male" className="bg-surface">Nam</option>
            <option value="Female" className="bg-surface">Nữ</option>
            <option value="Other" className="bg-surface">Khác</option>
          </SelectField>
        </FormField>
        <FormField><Input label="Ngày sinh" type="date" error={errors.dateOfBirth?.message} {...register("dateOfBirth")} /></FormField>
        <FormField><Input label="Địa chỉ" autoComplete="street-address" error={errors.address?.message} {...register("address")} /></FormField>
        <FormField>
          <div className="pt-3">
            <Button type="submit" loading={saving} disabled={!isDirty}>Lưu thay đổi</Button>
          </div>
        </FormField>
      </form>
    </FormCard>
  );
}

// ============================== PASSWORD ==============================

const passwordSchema = z
  .object({
    currentPassword: z.string().min(1, "Vui lòng nhập mật khẩu hiện tại"),
    newPassword: newPasswordSchema,
    confirmPassword: z.string().min(1, "Vui lòng nhập lại mật khẩu mới"),
  })
  .refine((v) => v.newPassword === v.confirmPassword, { path: ["confirmPassword"], message: "Mật khẩu nhập lại không khớp" })
  .refine((v) => v.newPassword !== v.currentPassword, { path: ["newPassword"], message: "Mật khẩu mới phải khác mật khẩu hiện tại" });

type PasswordData = z.infer<typeof passwordSchema>;
const PASSWORD_FIELDS = ["currentPassword", "newPassword"] as const;

function ChangePasswordPanel() {
  const setSession = useAuthStore((s) => s.setSession);
  const userName = useAuthStore((s) => s.user?.userName ?? "");
  const [saving, setSaving] = useState(false);
  const { register, handleSubmit, setError, reset, formState: { errors } } = useForm<PasswordData>({
    resolver: zodResolver(passwordSchema),
  });

  const onSubmit = async (form: PasswordData) => {
    setSaving(true);
    try {
      const res = await authService.changePassword({ currentPassword: form.currentPassword, newPassword: form.newPassword });
      if (!res.success) return toast.error(apiErrorText(res));
      // Every old session was revoked: continue with the new token pair.
      const { accessToken, refreshToken, user } = res.data;
      setSession(user, accessToken, refreshToken);
      setAuthCookie(accessToken);
      reset();
      toast.success(res.message || "Đã đổi mật khẩu");
    } catch (e) {
      if (!applyFieldErrors(e, PASSWORD_FIELDS, setError)) toast.error(extractErrorMessage(e));
    } finally {
      setSaving(false);
    }
  };

  return (
    <Panel title="Đổi mật khẩu" className="w-full max-w-sm">
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-6" noValidate>
        {/* Lets password managers attach the new password to the right account. */}
        <input type="text" name="username" autoComplete="username" value={userName} readOnly hidden />
        <Input label="Mật khẩu hiện tại" type="password" autoComplete="current-password"
          error={errors.currentPassword?.message} {...register("currentPassword")} />
        <Input label="Mật khẩu mới" type="password" autoComplete="new-password" placeholder="Tối thiểu 8 ký tự"
          error={errors.newPassword?.message} {...register("newPassword")} />
        <Input label="Nhập lại mật khẩu mới" type="password" autoComplete="new-password"
          error={errors.confirmPassword?.message} {...register("confirmPassword")} />
        <p className="text-xs text-dim">Sau khi đổi, các thiết bị khác đang đăng nhập sẽ bị đăng xuất.</p>
        <Button type="submit" size="sm" loading={saving}>Đổi mật khẩu</Button>
      </form>
    </Panel>
  );
}
