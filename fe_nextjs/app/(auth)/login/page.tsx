"use client";

import { Suspense, useState, useEffect } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import toast from "react-hot-toast";
import { authService } from "@/services/auth.service";
import { useAuthStore } from "@/stores/auth-store";
import { extractErrorMessage } from "@/lib/error";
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
        document.cookie = `auth-token=${accessToken}; path=/; max-age=${60 * 60 * 24 * 7}`;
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
    <div className="min-h-screen bg-void flex">
      {/* Left decorative panel */}
      <div className="hidden lg:flex w-1/2 relative flex-col justify-between p-12 border-r border-rim overflow-hidden">
        {/* Background grid lines */}
        <div
          className="absolute inset-0 opacity-[0.03]"
          style={{
            backgroundImage:
              "linear-gradient(var(--chalk) 1px, transparent 1px), linear-gradient(90deg, var(--chalk) 1px, transparent 1px)",
            backgroundSize: "48px 48px",
          }}
        />

        {/* Corner accent */}
        <div className="absolute top-0 left-0 w-24 h-24">
          <div className="absolute top-0 left-0 w-full h-px bg-gold opacity-40" />
          <div className="absolute top-0 left-0 h-full w-px bg-gold opacity-40" />
        </div>
        <div className="absolute bottom-0 right-0 w-24 h-24">
          <div className="absolute bottom-0 right-0 w-full h-px bg-gold opacity-40" />
          <div className="absolute bottom-0 right-0 h-full w-px bg-gold opacity-40" />
        </div>

        {/* Top label */}
        <div className="relative z-10">
          <span className="text-[10px] uppercase tracking-[0.25em] text-gold">
            HTC Group
          </span>
        </div>

        {/* Big decorative text */}
        <div className="relative z-10 select-none">
          <p
            className="text-[120px] leading-none font-light text-chalk opacity-[0.04] absolute -top-10 -left-4 pointer-events-none"
            style={{ fontFamily: "var(--font-cormorant)" }}
          >
            HTC
          </p>
          <h2
            className="text-5xl leading-tight text-chalk"
            style={{ fontFamily: "var(--font-cormorant)", fontWeight: 300 }}
          >
            Trang
            <br />
            <span className="text-gold italic">quản trị</span>
          </h2>
          <p className="mt-4 text-sm text-dim max-w-xs leading-relaxed">
            Quản lý sản phẩm, bài viết, media và tài khoản của website.
          </p>
        </div>

        {/* Bottom system info */}
        <div
          className="relative z-10 text-[10px] text-ash space-y-1"
          style={{ fontFamily: "var(--font-jetbrains)" }}
        >
          <p>HTC GROUP · CMS</p>
        </div>
      </div>

      {/* Right login panel */}
      <div className="flex-1 flex items-center justify-center p-8 lg:p-16">
        <div className="w-full max-w-sm animate-fade-in">
          {/* Mobile logo */}
          <div className="lg:hidden mb-10 flex items-center gap-2.5">
            <div className="w-7 h-7 bg-gold-ghost border border-gold-dim flex items-center justify-center">
              <span
                className="text-gold text-xs font-bold"
                style={{ fontFamily: "var(--font-jetbrains)" }}
              >
                HTC
              </span>
            </div>
            <span
              className="text-chalk text-lg"
              style={{ fontFamily: "var(--font-cormorant)", fontWeight: 600 }}
            >
              HTC Group
            </span>
          </div>

          {/* Heading */}
          <div className="mb-10">
            <p className="text-[10px] uppercase tracking-[0.2em] text-gold mb-3">
              Xác thực
            </p>
            <h1
              className="text-4xl text-chalk leading-none"
              style={{ fontFamily: "var(--font-cormorant)", fontWeight: 600 }}
            >
              Đăng nhập
            </h1>
            <p className="text-sm text-dim mt-2">
              Nhập tài khoản để vào trang quản trị.
            </p>
          </div>

          {/* Form */}
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-7">
            <Input
              label="Tên đăng nhập hoặc email"
              autoComplete="username"
              error={errors.userNameOrEmail?.message}
              {...register("userNameOrEmail")}
            />

            <Input
              label="Mật khẩu"
              autoComplete="current-password"
              type="password"
              placeholder="••••••••"
              error={errors.password?.message}
              {...register("password")}
            />

            <div className="pt-2">
              <Button
                type="submit"
                loading={loading}
                className="w-full"
                size="lg"
              >
                {loading ? "Đang đăng nhập" : "Đăng nhập"}
              </Button>
            </div>
          </form>

          {/* Footer */}
          <p
            className="mt-10 text-[10px] text-ash text-center tracking-widest uppercase"
            style={{ fontFamily: "var(--font-jetbrains)" }}
          >
            HTC Group · Khu vực quản trị
          </p>
        </div>
      </div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={<PageLoading />}>
      <LoginForm_ />
    </Suspense>
  );
}
