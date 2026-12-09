"use client";

import { useState } from "react";
import Link from "next/link";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import toast from "react-hot-toast";
import { ArrowLeft, MailCheck } from "lucide-react";
import { authService } from "@/services/auth.service";
import { apiErrorText, applyFieldErrors, extractErrorMessage } from "@/lib/error";
import { AuthShell } from "@/components/layout/auth-shell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

const schema = z.object({
  email: z.string().trim().min(1, "Vui lòng nhập email").email("Email không hợp lệ"),
});

type FormData = z.infer<typeof schema>;

export default function ForgotPasswordPage() {
  const [loading, setLoading] = useState(false);
  const [sentMessage, setSentMessage] = useState<string | null>(null);
  const { register, handleSubmit, setError, getValues, formState: { errors } } = useForm<FormData>({
    resolver: zodResolver(schema),
  });

  const onSubmit = async (data: FormData) => {
    setLoading(true);
    try {
      const res = await authService.forgotPassword(data);
      if (!res.success) return toast.error(apiErrorText(res));
      // Same answer whether or not the email exists: do not reveal registered accounts.
      setSentMessage(res.message);
    } catch (e) {
      if (!applyFieldErrors(e, ["email"], setError)) toast.error(extractErrorMessage(e));
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthShell
      eyebrow="Khôi phục tài khoản"
      title="Quên mật khẩu"
      description={sentMessage ? undefined : "Nhập email của tài khoản, chúng tôi sẽ gửi liên kết đặt lại mật khẩu."}
    >
      {sentMessage ? (
        <div className="space-y-6" role="status">
          <div className="flex gap-3 border border-gold-dim bg-gold-ghost p-4">
            <MailCheck className="mt-0.5 h-4 w-4 shrink-0 text-gold" />
            <div className="space-y-2 text-sm text-mist">
              <p>{sentMessage}</p>
              <p className="text-xs text-dim">
                Liên kết có hiệu lực trong thời gian ngắn và chỉ dùng được một lần. Không thấy email? Kiểm tra thư mục spam
                hoặc gửi lại sau ít phút.
              </p>
            </div>
          </div>
          <div className="flex items-center justify-between gap-3">
            <Button type="button" variant="ghost" size="sm" onClick={() => onSubmit(getValues())} loading={loading}>
              Gửi lại
            </Button>
            <Link href="/login/" className="text-xs text-dim transition-colors hover:text-gold">
              Quay lại đăng nhập
            </Link>
          </div>
        </div>
      ) : (
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-7" noValidate>
          <Input
            label="Email"
            type="email"
            autoComplete="email"
            autoFocus
            error={errors.email?.message}
            {...register("email")}
          />
          <div className="space-y-4 pt-2">
            <Button type="submit" loading={loading} className="w-full" size="lg">
              {loading ? "Đang gửi" : "Gửi liên kết đặt lại"}
            </Button>
            <Link href="/login/" className="flex items-center justify-center gap-1.5 text-xs text-dim transition-colors hover:text-gold">
              <ArrowLeft className="h-3.5 w-3.5" />
              Quay lại đăng nhập
            </Link>
          </div>
        </form>
      )}
    </AuthShell>
  );
}
