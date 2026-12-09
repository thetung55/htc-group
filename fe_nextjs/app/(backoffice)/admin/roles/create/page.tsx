"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import toast from "react-hot-toast";
import { ArrowLeft } from "lucide-react";
import { permissionService, roleService } from "@/services/role.service";
import { apiErrorText, applyFieldErrors, extractErrorMessage } from "@/lib/error";
import { P, useCan } from "@/lib/permissions";
import { AdminPage, Panel, RequirePermission } from "@/components/admin/admin-ui";
import { PermissionMatrix } from "@/components/admin/permission-matrix";
import { useApi } from "@/components/admin/use-api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { FormCard, FormField, TextareaField } from "@/components/ui/form-card";

const schema = z.object({
  roleName: z.string().trim().min(1, "Vui lòng nhập tên vai trò").max(50, "Tối đa 50 ký tự"),
  description: z.string().max(500, "Tối đa 500 ký tự").optional(),
});

type FormData = z.infer<typeof schema>;
const FIELDS = Object.keys(schema.shape) as (keyof FormData)[];

export default function CreateRolePage() {
  return (
    <RequirePermission code={P.roles.create}>
      <CreateRole />
    </RequirePermission>
  );
}

function CreateRole() {
  const router = useRouter();
  const can = useCan();
  const catalog = useApi(can(P.permissions.list) ? "permissions" : null, () => permissionService.getAll());
  const [permissionIds, setPermissionIds] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);
  const { register, handleSubmit, setError, formState: { errors } } = useForm<FormData>({ resolver: zodResolver(schema) });

  const onSubmit = async (data: FormData) => {
    setLoading(true);
    try {
      const res = await roleService.create({ ...data, permissionIds });
      if (!res.success) return toast.error(apiErrorText(res));
      toast.success(res.message || "Đã tạo vai trò.");
      router.push(can(P.roles.get) ? `/admin/roles/${res.data.id}/edit/` : "/admin/roles/");
    } catch (e) {
      applyFieldErrors(e, FIELDS, setError);
      toast.error(extractErrorMessage(e));
    } finally {
      setLoading(false);
    }
  };

  return (
    <AdminPage title="Thêm vai trò" subtitle="Vai trò">
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-6" noValidate>
        <FormCard>
          <div className="space-y-7">
            <FormField><Input label="Tên vai trò" placeholder="VD: BIEN_TAP" error={errors.roleName?.message} {...register("roleName")} /></FormField>
            <FormField><TextareaField label="Mô tả" rows={3} error={errors.description?.message} {...register("description")} /></FormField>
          </div>
        </FormCard>
        {can(P.permissions.list) && (
          <Panel title="Quyền">
            {catalog.error ? <p className="text-sm text-danger">{catalog.error}</p>
              : !catalog.data ? <p className="text-sm text-dim">Đang tải…</p>
              : <PermissionMatrix modules={catalog.data} value={permissionIds} onChange={setPermissionIds} />}
          </Panel>
        )}
        <div className="flex items-center gap-3">
          <Button type="submit" loading={loading}>Tạo vai trò</Button>
          <Button type="button" variant="ghost" onClick={() => router.push("/admin/roles/")}><ArrowLeft className="h-3.5 w-3.5" />Hủy</Button>
        </div>
      </form>
    </AdminPage>
  );
}
