"use client";

import { useState } from "react";
import toast from "react-hot-toast";
import { Lock, Pencil, Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  AdminPage, FieldLabel, FormActions, IconButton, Modal, boxInput, useConfirm,
} from "@/components/admin/admin-ui";
import { NumberField, TextField, enField, flattenTree, nextSortOrder, nn } from "@/components/admin/content-fields";
import { DetailFields, Drawer, EditButton, externalLink } from "@/components/admin/detail-view";
import { ListTable, useListState, type Column } from "@/components/admin/list-table";
import { RetranslateFieldButton, TranslateAllButton, useQuickTranslate } from "@/components/admin/translation-tools";
import { useApi } from "@/components/admin/use-api";
import { P, useCan } from "@/lib/permissions";
import { apiErrorText, extractErrorMessage, extractFieldErrors } from "@/lib/error";
import { categoryAdmin, type TranslationResource } from "@/services/content-admin.service";
import type { AdminCategory, CategoryKind, SaveCategory } from "@/types/admin-content";

const TABS: { kind: Exclude<CategoryKind, "product">; label: string; perm: Record<"list" | "create" | "update" | "delete", string>; publicPrefix: string }[] = [
  { kind: "post", label: "Danh mục bài viết", perm: P.postCategories, publicPrefix: "/category/" },
  { kind: "download", label: "Danh mục tài liệu", perm: P.downloadCategories, publicPrefix: "/danh-muc-download/" },
];

export default function CategoriesPage() {
  const can = useCan();
  const tabs = TABS.filter((t) => can(t.perm.list));
  const [active, setActive] = useState<Exclude<CategoryKind, "product"> | null>(null);
  const current = tabs.find((t) => t.kind === active) ?? tabs[0];

  if (!current)
    return (
      <div className="flex flex-col items-center gap-3 py-24 text-center">
        <Lock className="h-8 w-8 text-ash" />
        <p className="text-sm text-mist">Bạn không có quyền truy cập mục này.</p>
      </div>
    );

  return (
    <AdminPage title="Danh mục" subtitle="Nội dung">
      <div role="tablist" aria-label="Loại danh mục" className="mb-6 inline-flex gap-1 rounded-lg border border-rim bg-void p-1">
        {tabs.map((t) => (
          <button
            key={t.kind}
            role="tab"
            type="button"
            aria-selected={t.kind === current.kind}
            onClick={() => setActive(t.kind)}
            className={`cursor-pointer rounded-md px-4 py-2 text-xs font-medium transition-all ${
              t.kind === current.kind
                ? "bg-gold/15 text-gold ring-1 ring-gold/35"
                : "text-dim hover:text-chalk"
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>
      <CategoryTab key={current.kind} tab={current} />
    </AdminPage>
  );
}

function CategoryTab({ tab }: { tab: (typeof TABS)[number] }) {
  const can = useCan();
  const [dialog, confirm] = useConfirm();
  const list = useListState({ syncUrl: false });
  const api = categoryAdmin(tab.kind);
  const { data, loading, error, reload } = useApi(`cats:${tab.kind}`, () => api.list());
  const [editing, setEditing] = useState<AdminCategory | "new" | null>(null);
  const [viewing, setViewing] = useState<AdminCategory | null>(null);
  const rows = flattenTree(data ?? []).map(({ cat, depth }) => ({ ...cat, depth }));
  const parentName = (c: AdminCategory) => rows.find((x) => x.id === c.parentId)?.name;
  // Indentation only makes sense in tree order.
  const isTree = !list.sortBy && !list.keyword && Object.keys(list.filters).length === 0;
  const publicUrl = (c: AdminCategory) => `${tab.publicPrefix}${c.slug}/`;

  const columns: Column<(typeof rows)[number]>[] = [
    {
      key: "name", header: "Tên", className: "", sortValue: (c) => c.name,
      cell: (c) => (
        <span className="font-medium text-chalk" style={{ paddingLeft: isTree ? c.depth * 20 : 0 }}>
          {isTree && c.depth > 0 && <span className="text-ash">— </span>}{c.name}
        </span>
      ),
      filters: [{ key: "name", label: "Tên", type: "text", value: (c) => `${c.name} ${c.nameEn ?? ""}` }],
    },
    {
      key: "parent", header: "Danh mục cha", cell: (c) => parentName(c) ?? "—", sortValue: parentName,
      filters: [{
        key: "parentId", label: "Danh mục cha", type: "select", value: (c) => c.parentId,
        options: rows.filter((x) => rows.some((c) => c.parentId === x.id)).map((x) => ({ value: x.id, label: x.name })),
      }],
    },
    {
      key: "slug", header: "Đường dẫn", className: "text-xs text-dim", sortValue: (c) => c.slug,
      cell: (c) => <a href={publicUrl(c)} target="_blank" rel="noopener" className="hover:text-gold">{publicUrl(c)}</a>,
      filters: [{ key: "slug", label: "Đường dẫn", type: "text", value: publicUrl }],
    },
    {
      key: "itemCount", header: "Số mục", align: "right", cell: (c) => c.itemCount, sortValue: (c) => c.itemCount,
      filters: [{ key: "itemCount", label: "Số mục", type: "number", value: (c) => c.itemCount }],
    },
    {
      key: "sortOrder", header: "Thứ tự", align: "right", cell: (c) => c.sortOrder, sortValue: (c) => c.sortOrder,
      filters: [{ key: "sortOrder", label: "Thứ tự", type: "number", value: (c) => c.sortOrder }],
    },
  ];

  const remove = async (c: AdminCategory) => {
    if (!(await confirm(`Xóa danh mục "${c.name}"?`))) return;
    try {
      const r = await api.remove(c.id);
      if (!r.success) return toast.error(apiErrorText(r));
      toast.success("Đã xóa danh mục");
      reload();
    } catch (e) { toast.error(extractErrorMessage(e)); }
  };

  return (
    <>
      <div className="mb-4 flex items-center justify-between">
        <p className="text-xs text-dim">Danh mục đang có nội dung hoặc danh mục con thì không xóa được.</p>
        {can(tab.perm.create) && (
          <Button size="sm" onClick={() => setEditing("new")}><Plus className="h-3.5 w-3.5" /> Thêm danh mục</Button>
        )}
      </div>
      <ListTable
        list={list}
        columns={columns}
        data={rows}
        loading={loading}
        error={error}
        empty="Chưa có danh mục."
        searchPlaceholder="Tìm theo tên, đường dẫn…"
        onOpen={setViewing}
        actions={(c) => <>
          {can(tab.perm.update) && <IconButton title="Sửa" onClick={() => setEditing(c)}><Pencil className="h-3.5 w-3.5" /></IconButton>}
          {can(tab.perm.delete) && <IconButton title="Xóa" danger onClick={() => remove(c)}><Trash2 className="h-3.5 w-3.5" /></IconButton>}
        </>}
      />
      {viewing && (
        <Drawer title={viewing.name} onClose={() => setViewing(null)}
          footer={can(tab.perm.update) && <EditButton onClick={() => { setEditing(viewing); setViewing(null); }} />}>
          <DetailFields fields={[
            ["Tên danh mục", viewing.name],
            ["Tên danh mục (EN)", viewing.nameEn],
            ["Danh mục cha", parentName(viewing)],
            ["Đường dẫn", externalLink(publicUrl(viewing))],
            ["Mô tả", viewing.description],
            ["Mô tả (EN)", viewing.descriptionEn],
            ["Số mục", viewing.itemCount],
            ["Thứ tự", viewing.sortOrder],
          ]} />
        </Drawer>
      )}
      {editing && (
        <CategoryDialog
          kind={tab.kind}
          all={data ?? []}
          initial={editing === "new" ? null : editing}
          onClose={() => setEditing(null)}
          onSaved={() => { setEditing(null); reload(); }}
        />
      )}
      {dialog}
    </>
  );
}

/** Ids of a category and all its descendants (cannot be chosen as its parent). */
function selfAndDescendants(all: AdminCategory[], id: string) {
  const out = new Set([id]);
  let grew = true;
  while (grew) {
    grew = false;
    for (const c of all) if (c.parentId && out.has(c.parentId) && !out.has(c.id)) { out.add(c.id); grew = true; }
  }
  return out;
}

function CategoryDialog({ kind, all, initial, onClose, onSaved }: {
  kind: Exclude<CategoryKind, "product">;
  all: AdminCategory[];
  initial: AdminCategory | null;
  onClose: () => void;
  onSaved: () => void;
}) {
  const [saving, setSaving] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [sortOrderTouched, setSortOrderTouched] = useState(Boolean(initial));
  const siblingNextOrder = (parentId: string) =>
    nextSortOrder(all.filter((c) => (c.parentId ?? "") === parentId));
  const [f, setF] = useState({
    name: initial?.name ?? "",
    nameEn: initial?.nameEn ?? "",
    slug: initial?.slug ?? "",
    description: initial?.description ?? "",
    descriptionEn: initial?.descriptionEn ?? "",
    parentId: initial?.parentId ?? "",
    sortOrder: initial?.sortOrder ?? siblingNextOrder(initial?.parentId ?? ""),
  });
  const excluded = initial ? selfAndDescendants(all, initial.id) : new Set<string>();
  const parents = flattenTree(all).filter(({ cat }) => !excluded.has(cat.id));

  const translationResource: TranslationResource = kind === "post" ? "postCategory" : "downloadCategory";

  const qt = useQuickTranslate({
    resource: translationResource,
    id: initial?.id ?? null,
    getPairs: () => [
      { sourceKey: "name", targetKey: "nameEn", sourceValue: f.name, targetValue: f.nameEn },
      { sourceKey: "description", targetKey: "descriptionEn", sourceValue: f.description, targetValue: f.descriptionEn },
    ],
    applyFields: (translated) => setF((s) => ({ ...s, ...translated })),
  });

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!f.name.trim()) return setErrors({ name: "Vui lòng nhập tên danh mục" });
    if (f.slug.trim() && !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(f.slug.trim())) return setErrors({ slug: "Chỉ dùng chữ thường không dấu, số và dấu gạch ngang" });
    setErrors({});
    const body: SaveCategory = {
      name: f.name.trim(),
      nameEn: enField(f.nameEn),
      slug: nn(f.slug),
      description: nn(f.description),
      descriptionEn: enField(f.descriptionEn),
      parentId: f.parentId || null,
      sortOrder: f.sortOrder,
      imageMediaId: null,
    };
    setSaving(true);
    try {
      const api = categoryAdmin(kind);
      const r = initial ? await api.update(initial.id, body) : await api.create(body);
      if (!r.success) return toast.error(apiErrorText(r));
      toast.success(initial ? "Đã lưu danh mục" : "Đã tạo danh mục");
      onSaved();
    } catch (err) {
      setErrors(extractFieldErrors(err));
      toast.error(extractErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal title={initial ? `Sửa danh mục: ${initial.name}` : "Thêm danh mục"} onClose={onClose}>
      <form onSubmit={submit} noValidate className="space-y-5">
        <div className="flex justify-end">
          <TranslateAllButton loading={qt.translating} disabled={!qt.hasAnySource} onClick={qt.translateMissing} />
        </div>
        <TextField id="cat-name" label="Tên danh mục" required value={f.name} onChange={(v) => setF({ ...f, name: v })} error={errors.name} maxLength={200} />
        <TextField
          id="cat-name-en"
          label="Tên danh mục (EN)"
          value={f.nameEn}
          onChange={(v) => setF({ ...f, nameEn: v })}
          error={errors.nameEn}
          maxLength={200}
          labelAction={
            <RetranslateFieldButton
              fieldLabel="Tên danh mục (EN)"
              loading={qt.isFieldTranslating("name")}
              disabled={!f.name.trim() || qt.translating}
              onClick={() => qt.retranslateField("name")}
            />
          }
        />
        <TextField id="cat-slug" label="Đường dẫn (slug)" value={f.slug} onChange={(v) => setF({ ...f, slug: v })} error={errors.slug} hint="Để trống để tạo tự động." maxLength={255} />
        <div>
          <FieldLabel htmlFor="cat-parent">Danh mục cha</FieldLabel>
          <select id="cat-parent" className={`${boxInput} [&>option]:bg-surface`} value={f.parentId} onChange={(e) => {
            const nextParentId = e.target.value;
            setF((s) => ({
              ...s,
              parentId: nextParentId,
              sortOrder: !initial && !sortOrderTouched ? siblingNextOrder(nextParentId) : s.sortOrder,
            }));
          }}>
            <option value="">— Không có —</option>
            {parents.map(({ cat, depth }) => (
              <option key={cat.id} value={cat.id}>{"  ".repeat(depth)}{depth ? "— " : ""}{cat.name}</option>
            ))}
          </select>
        </div>
        <TextField id="cat-desc" label="Mô tả" value={f.description} onChange={(v) => setF({ ...f, description: v })} multiline rows={3} />
        <TextField
          id="cat-desc-en"
          label="Mô tả (EN)"
          value={f.descriptionEn}
          onChange={(v) => setF({ ...f, descriptionEn: v })}
          multiline
          rows={3}
          labelAction={
            <RetranslateFieldButton
              fieldLabel="Mô tả (EN)"
              loading={qt.isFieldTranslating("description")}
              disabled={!f.description.trim() || qt.translating}
              onClick={() => qt.retranslateField("description")}
            />
          }
        />
        <NumberField id="cat-sort" label="Thứ tự" value={f.sortOrder} onChange={(v) => { setSortOrderTouched(true); setF({ ...f, sortOrder: v }); }} hint="Số nhỏ đứng trước." />
        <FormActions saving={saving} onCancel={onClose} submitLabel={initial ? "Lưu" : "Tạo danh mục"} />
      </form>
    </Modal>
  );
}
