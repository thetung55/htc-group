"use client";

import { Suspense, useState, useEffect } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import toast from "react-hot-toast";
import { authService } from "@/services/auth.service";
import { useAuthStore } from "@/stores/auth-store";
import { useAuthHydrated } from "@/hooks/use-auth-hydrated";
import { extractErrorMessage } from "@/lib/error";
import { setAuthCookie } from "@/lib/auth-cookie";
import { AuthShell } from "@/components/layout/auth-shell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { PageLoading } from "@/components/ui/loading";

const loginSchema = z.object({
  userNameOrEmail: z.string().min(1, "Vui lòng nhập tên đăng nhập hoặc email"),
  password: z.string().min(1, "Vui lòng nhập mật khẩu"),
});

type LoginForm = z.infer<typeof loginSchema>;

function LoginForm_() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const requested = searchParams.get("returnUrl") ?? "";
  // Only return to admin pages on this site (no open redirect).
  const returnUrl = /^\/admin(\/|$)/.test(requested) ? requested : "/admin/";
  const { isAuthenticated, setAuth } = useAuthStore();
  const hydrated = useAuthHydrated();
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (isAuthenticated) {
      router.replace(returnUrl);
    }
  }, [isAuthenticated, returnUrl, router]);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<LoginForm>({ resolver: zodResolver(loginSchema) });

  const onSubmit = async (data: LoginForm) => {
    setLoading(true);
    try {
      const response = await authService.login(data);
      if (response.success) {
        const { accessToken, refreshToken, user } = response.data;
        setAuth(user, accessToken, refreshToken);
        setAuthCookie(accessToken);
        toast.success("Đăng nhập thành công");
        router.push(returnUrl);
      } else {
        toast.error(response.message || "Đăng nhập thất bại");
      }
    } catch (error: unknown) {
      toast.error(extractErrorMessage(error));
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthShell eyebrow="Xác thực" title="Đăng nhập" description="Nhập tài khoản để vào trang quản trị.">
      <form method="post" onSubmit={handleSubmit(onSubmit)} className="space-y-7">
        <Input
          label="Tên đăng nhập hoặc email"
          autoComplete="username"
          disabled={!hydrated}
          error={errors.userNameOrEmail?.message}
          {...register("userNameOrEmail")}
        />

        <Input
          label="Mật khẩu"
          autoComplete="current-password"
          disabled={!hydrated}
          type="password"
          placeholder="••••••••"
          error={errors.password?.message}
          {...register("password")}
        />

        <div className="-mt-3 text-right">
          <Link href="/forgot-password/" className="text-xs text-dim transition-colors hover:text-gold">
            Quên mật khẩu?
          </Link>
        </div>

        <div className="pt-2">
          <Button
            type="submit"
            loading={loading}
            disabled={!hydrated}
            className="w-full"
            size="lg"
          >
            {loading ? "Đang đăng nhập" : "Đăng nhập"}
          </Button>
        </div>
      </form>
    </AuthShell>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={<PageLoading />}>
      <LoginForm_ />
    </Suspense>
  );
}
