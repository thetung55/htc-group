"use client";

import { useParams } from "next/navigation";
import { AdminPage, RequirePermission } from "@/components/admin/admin-ui";
import { ProductForm } from "@/components/admin/product-form";
import { useApi } from "@/components/admin/use-api";
import { FormSkeleton } from "@/components/ui/skeleton";
import { P } from "@/lib/permissions";
import { productAdmin } from "@/services/content-admin.service";

export default function EditProductPage() {
  return (
    <RequirePermission code={P.products.update}>
      <EditProduct />
    </RequirePermission>
  );
}

function EditProduct() {
  const { id } = useParams<{ id: string }>();
  const { data, loading, error, reload } = useApi(`product:${id}`, () => productAdmin.getById(id));
  return (
    <AdminPage title={data?.name ?? "Sửa sản phẩm"} subtitle="Sửa sản phẩm">
      {error ? <p className="text-sm text-danger">{error}</p>
        : !data || data.id !== id ? (loading ? <FormSkeleton /> : null)
        : <ProductForm key={JSON.stringify(data)} initial={data} onSaved={reload} />}
    </AdminPage>
  );
}
