"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import toast from "react-hot-toast";
import { ArrowLeft } from "lucide-react";
import { userService } from "@/services/user.service";
import { apiErrorText, applyFieldErrors, extractErrorMessage } from "@/lib/error";
import { P, useCan } from "@/lib/permissions";
import { AdminPage, RequirePermission } from "@/components/admin/admin-ui";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { FormCard, FormField } from "@/components/ui/form-card";

const schema = z.object({
  userName: z.string().min(3, "Tối thiểu 3 ký tự").max(50, "Tối đa 50 ký tự"),
  email: z.string().email("Email không hợp lệ"),
  password: z.string().min(6, "Tối thiểu 6 ký tự"),
});

type FormData = z.infer<typeof schema>;
const FIELDS = Object.keys(schema.shape) as (keyof FormData)[];

export default function CreateUserPage() {
  return (
    <RequirePermission code={P.users.create}>
      <CreateUser />
    </RequirePermission>
  );
}

function CreateUser() {
  const router = useRouter();
  const can = useCan();
  const [loading, setLoading] = useState(false);
  const { register, handleSubmit, setError, formState: { errors } } = useForm<FormData>({ resolver: zodResolver(schema) });

  const onSubmit = async (data: FormData) => {
    setLoading(true);
    try {
      const res = await userService.create(data);
      if (!res.success) return toast.error(apiErrorText(res));
      toast.success("Đã tạo người dùng");
      // Next step is usually assigning a role.
      router.push(can(P.users.get) && can(P.users.update) ? `/admin/users/${res.data.id}/edit/` : "/admin/users/");
    } catch (e) {
      applyFieldErrors(e, FIELDS, setError);
      toast.error(extractErrorMessage(e));
    } finally {
      setLoading(false);
    }
  };

  return (
    <AdminPage title="Thêm người dùng" subtitle="Người dùng">
      <FormCard>
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-7" noValidate>
          <FormField>
            <Input label="Tên đăng nhập" autoComplete="off" error={errors.userName?.message} {...register("userName")} />
          </FormField>
          <FormField>
            <Input label="Email" type="email" autoComplete="off" error={errors.email?.message} {...register("email")} />
          </FormField>
          <FormField>
            <Input label="Mật khẩu" type="password" autoComplete="new-password" placeholder="••••••" error={errors.password?.message} {...register("password")} />
          </FormField>
          <FormField>
            <div className="flex items-center gap-3 pt-3">
              <Button type="submit" loading={loading}>Tạo người dùng</Button>
              <Button type="button" variant="ghost" onClick={() => router.push("/admin/users/")}>
                <ArrowLeft className="h-3.5 w-3.5" />Hủy
              </Button>
            </div>
          </FormField>
        </form>
      </FormCard>
    </AdminPage>
  );
}
