"use client";

import { useState } from "react";
import Link from "next/link";
import toast from "react-hot-toast";
import { Pencil, Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  AdminPage, DataTable, FilterSelect, IconButton, RequirePermission, SearchBox, StatusBadge, Thumb, Toolbar,
  formatDate, td, th, useConfirm,
} from "@/components/admin/admin-ui";
import { CategoryOptions, useCategories } from "@/components/admin/content-fields";
import { useApi } from "@/components/admin/use-api";
import { P, useCan } from "@/lib/permissions";
import { apiErrorText, extractErrorMessage } from "@/lib/error";
import { productAdmin } from "@/services/content-admin.service";
import type { PublishStatus } from "@/types/admin-content";

export default function ProductsPage() {
  return (
    <RequirePermission code={P.products.list}>
      <ProductList />
    </RequirePermission>
  );
}

function ProductList() {
  const can = useCan();
  const [dialog, confirm] = useConfirm();
  const { categories } = useCategories("product");
  const [keyword, setKeyword] = useState("");
  const [q, setQ] = useState({ keyword: "", categoryId: "", publishStatus: "", page: 1 });
  const set = (patch: Partial<typeof q>) => setQ((s) => ({ ...s, page: 1, ...patch }));

  const { data, loading, error, reload } = useApi(JSON.stringify(q), () =>
    productAdmin.list({
      keyword: q.keyword,
      categoryId: q.categoryId,
      publishStatus: (q.publishStatus || undefined) as PublishStatus | undefined,
      page: q.page,
      pageSize: 20,
    }));

  const remove = async (id: string, name: string) => {
    if (!(await confirm(`Xóa sản phẩm "${name}"? Thao tác không thể hoàn tác.`))) return;
    try {
      const r = await productAdmin.remove(id);
      if (!r.success) return toast.error(apiErrorText(r));
      toast.success("Đã xóa sản phẩm");
      reload();
    } catch (e) { toast.error(extractErrorMessage(e)); }
  };

  return (
    <AdminPage title="Sản phẩm" subtitle="Nội dung"
      actions={can(P.products.create) && (
        <Link href="/admin/products/new/"><Button size="sm"><Plus className="h-3.5 w-3.5" /> Thêm sản phẩm</Button></Link>
      )}>
      <Toolbar>
        <SearchBox value={keyword} onChange={setKeyword} onSubmit={() => set({ keyword: keyword.trim() })} placeholder="Tìm theo tên, mô tả…" />
        <FilterSelect label="Danh mục" value={q.categoryId} onChange={(v) => set({ categoryId: v })}>
          <option value="">Tất cả danh mục</option>
          <CategoryOptions categories={categories} />
        </FilterSelect>
        <FilterSelect label="Trạng thái" value={q.publishStatus} onChange={(v) => set({ publishStatus: v })}>
          <option value="">Mọi trạng thái</option>
          <option value="Published">Đã xuất bản</option>
          <option value="Draft">Nháp</option>
        </FilterSelect>
      </Toolbar>
      {error && <p className="mb-4 text-sm text-danger">{error}</p>}

      <DataTable
        colSpan={5}
        data={data}
        loading={loading}
        empty="Không có sản phẩm nào."
        onPage={(page) => setQ((s) => ({ ...s, page }))}
        head={<>
          <th className={th}>Sản phẩm</th>
          <th className={th}>Danh mục</th>
          <th className={th}>Trạng thái</th>
          <th className={th}>Cập nhật</th>
          <th className={`${th} text-right`}>Thao tác</th>
        </>}
        rows={(items) => items.map((p) => (
          <tr key={p.id} className="border-b border-rim/50 transition-colors hover:bg-surface-hi">
            <td className={td}>
              <div className="flex items-center gap-3">
                <Thumb src={p.coverUrl} />
                <div className="min-w-0">
                  {can(P.products.get) && can(P.products.update) ? (
                    <Link href={`/admin/products/${p.id}/`} className="font-medium text-chalk hover:text-gold">{p.name}</Link>
                  ) : <span className="font-medium text-chalk">{p.name}</span>}
                  <p className="truncate text-xs text-dim">{p.slug}</p>
                </div>
              </div>
            </td>
            <td className={`${td} text-xs text-mist`}>{p.categories.map((c) => c.name).join(", ") || "—"}</td>
            <td className={td}><StatusBadge status={p.publishStatus} /></td>
            <td className={`${td} text-xs text-dim`}>{formatDate(p.updatedDate ?? p.publishedAt)}</td>
            <td className={td}>
              <div className="flex justify-end gap-1">
                {can(P.products.get) && can(P.products.update) && (
                  <Link href={`/admin/products/${p.id}/`} title="Sửa" aria-label="Sửa"
                    className="flex h-7 w-7 items-center justify-center border border-rim text-dim hover:border-rim-hi hover:text-chalk">
                    <Pencil className="h-3 w-3" />
                  </Link>
                )}
                {can(P.products.delete) && (
                  <IconButton title="Xóa" danger onClick={() => remove(p.id, p.name)}><Trash2 className="h-3 w-3" /></IconButton>
                )}
              </div>
            </td>
          </tr>
        ))}
      />
      {dialog}
    </AdminPage>
  );
}
