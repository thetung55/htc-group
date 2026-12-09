"use client";

import { Suspense, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import toast from "react-hot-toast";
import { authService } from "@/services/auth.service";
import { useAuthStore } from "@/stores/auth-store";
import { apiErrorText, applyFieldErrors, extractErrorCode, extractErrorMessage } from "@/lib/error";
import { clearAuthCookie } from "@/lib/auth-cookie";
import { newPasswordSchema } from "@/lib/password";
import { AuthShell } from "@/components/layout/auth-shell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { PageLoading } from "@/components/ui/loading";

const schema = z
  .object({
    newPassword: newPasswordSchema,
    confirmPassword: z.string().min(1, "Vui lòng nhập lại mật khẩu mới"),
  })
  .refine((v) => v.newPassword === v.confirmPassword, { path: ["confirmPassword"], message: "Mật khẩu nhập lại không khớp" });

type FormData = z.infer<typeof schema>;

/** Error 1106: the link is wrong, expired or already used. */
const INVALID_TOKEN = 1106;

function ResetPasswordForm() {
  const router = useRouter();
  const token = useSearchParams().get("token") ?? "";
  const [loading, setLoading] = useState(false);
  const [invalidLink, setInvalidLink] = useState(!token);
  const { register, handleSubmit, setError, formState: { errors } } = useForm<FormData>({ resolver: zodResolver(schema) });

  const onSubmit = async (data: FormData) => {
    setLoading(true);
    try {
      const res = await authService.resetPassword({ token, newPassword: data.newPassword });
      if (!res.success) return toast.error(apiErrorText(res));
      // The API signed every session out: drop the local one too (another tab may hold the old session).
      useAuthStore.getState().logout();
      clearAuthCookie();
      toast.success(res.message || "Đặt lại mật khẩu thành công");
      router.replace("/login/");
    } catch (e) {
      if (extractErrorCode(e) === INVALID_TOKEN) setInvalidLink(true);
      else if (!applyFieldErrors(e, ["newPassword"], setError)) toast.error(extractErrorMessage(e));
    } finally {
      setLoading(false);
    }
  };

  if (invalidLink) {
    return (
      <AuthShell eyebrow="Khôi phục tài khoản" title="Liên kết không hợp lệ">
        <div className="space-y-6">
          <p className="text-sm text-mist">
            Liên kết đặt lại mật khẩu không đúng, đã hết hạn hoặc đã được sử dụng. Vui lòng yêu cầu liên kết mới.
          </p>
          <div className="flex items-center justify-between gap-3">
            <Button type="button" size="sm" onClick={() => router.push("/forgot-password/")}>
              Yêu cầu liên kết mới
            </Button>
            <Link href="/login/" className="text-xs text-dim transition-colors hover:text-gold">
              Quay lại đăng nhập
            </Link>
          </div>
        </div>
      </AuthShell>
    );
  }

  return (
    <AuthShell eyebrow="Khôi phục tài khoản" title="Đặt mật khẩu mới" description="Mật khẩu mới có hiệu lực ngay; mọi phiên đăng nhập cũ sẽ bị đăng xuất.">
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-7" noValidate>
        <Input
          label="Mật khẩu mới"
          type="password"
          autoComplete="new-password"
          placeholder="Tối thiểu 8 ký tự"
          autoFocus
          error={errors.newPassword?.message}
          {...register("newPassword")}
        />
        <Input
          label="Nhập lại mật khẩu mới"
          type="password"
          autoComplete="new-password"
          error={errors.confirmPassword?.message}
          {...register("confirmPassword")}
        />
        <div className="pt-2">
          <Button type="submit" loading={loading} className="w-full" size="lg">
            {loading ? "Đang lưu" : "Đặt lại mật khẩu"}
          </Button>
        </div>
      </form>
    </AuthShell>
  );
}

export default function ResetPasswordPage() {
  return (
    <Suspense fallback={<PageLoading />}>
      <ResetPasswordForm />
    </Suspense>
  );
}
