"use client";

import { AdminPage, RequirePermission } from "@/components/admin/admin-ui";
import { ProductForm } from "@/components/admin/product-form";
import { P } from "@/lib/permissions";

export default function NewProductPage() {
  return (
    <RequirePermission code={P.products.create}>
      <AdminPage title="Thêm sản phẩm" subtitle="Sản phẩm">
        <ProductForm />
      </AdminPage>
    </RequirePermission>
  );
}
