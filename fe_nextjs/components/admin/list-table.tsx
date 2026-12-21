"use client";

import { useEffect, useEffectEvent, useId, useState } from "react";
import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { ChevronDown, ChevronUp, ChevronsUpDown, Eye, SlidersHorizontal, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { formatAreaRange } from "@/lib/project-filter-url";
import type { AdminProjectAreaRange } from "@/types/admin-content";
import type { PagedResult } from "@/types/api";
import { DataTable, FieldLabel, SearchBox, Toolbar, boxInput, td, th } from "./admin-ui";

type Value = string | number | boolean | null | undefined;

export interface FilterOption { value: string; label: string }

export interface ColumnFilter<T> {
  /** API parameter. Number and date filters are ranges: `${key}From` and `${key}To`. */
  key: string;
  label: string;
  type: "text" | "select" | "number" | "date";
  options?: FilterOption[];
  /** Lists loaded in full (no paging) are filtered in the browser with this value. Text values are also searched by the keyword box. */
  value?: (row: T) => Value;
}

export interface Column<T> {
  /** Also the API `sortBy` key when `sortable`. */
  key: string;
  header: string;
  cell: (row: T) => React.ReactNode;
  className?: string;
  align?: "right";
  /** Paged lists: the API sorts by `key`. */
  sortable?: boolean;
  /** Lists loaded in full: sorted in the browser by this value. */
  sortValue?: (row: T) => Value;
  filters?: ColumnFilter<T>[];
}

export interface ListState {
  keyword: string;
  filters: Record<string, string>;
  sortBy: string;
  sortDescending: boolean;
  page: number;
}

const EMPTY: ListState = { keyword: "", filters: {}, sortBy: "", sortDescending: false, page: 1 };
const RESERVED = ["q", "sort", "dir", "page"];

function readUrl(params: URLSearchParams): ListState {
  const page = Number(params.get("page"));
  return {
    keyword: params.get("q") ?? "",
    sortBy: params.get("sort") ?? "",
    sortDescending: params.get("dir") === "desc",
    page: Number.isInteger(page) && page > 0 ? page : 1,
    filters: Object.fromEntries([...params].filter(([k, v]) => v && !RESERVED.includes(k))),
  };
}

function writeUrl(s: ListState): string {
  const params = new URLSearchParams(s.filters);
  if (s.keyword) params.set("q", s.keyword);
  if (s.sortBy) {
    params.set("sort", s.sortBy);
    params.set("dir", s.sortDescending ? "desc" : "asc");
  }
  if (s.page > 1) params.set("page", String(s.page));
  return params.toString();
}

/**
 * Keyword, column filters, sorting and page of a list. Kept in the URL so that going back from a detail
 * page restores the list; pass `syncUrl: false` for a list inside a dialog or tab.
 */
export function useListState({ syncUrl = true }: { syncUrl?: boolean } = {}) {
  const searchParams = useSearchParams();
  const pathname = usePathname();
  const [state, setState] = useState<ListState>(() =>
    (syncUrl && searchParams ? readUrl(new URLSearchParams(searchParams.toString())) : EMPTY));

  const query = writeUrl(state);
  useEffect(() => {
    if (!syncUrl || !pathname || window.location.search.replace(/^\?/, "") === query) return;
    window.history.replaceState(null, "", query ? `${pathname}?${query}` : pathname);
  }, [syncUrl, pathname, query]);

  return {
    ...state,
    /** Any change except paging goes back to page 1. */
    update: (patch: Partial<ListState>) => setState((s) => ({ ...s, page: 1, ...patch })),
    toggleSort: (key: string) => setState((s) => {
      if (s.sortBy !== key) return { ...s, page: 1, sortBy: key, sortDescending: false };
      return s.sortDescending
        ? { ...s, page: 1, sortBy: "", sortDescending: false }
        : { ...s, page: 1, sortDescending: true };
    }),
  };
}

export type ListController = ReturnType<typeof useListState>;

const DATE_ONLY = /^\d{4}-\d{2}-\d{2}$/;

/** Query parameters of a paged list. Date ranges cover whole local days. */
export function toQuery<P = Record<string, string | number | boolean>>(list: ListState, pageSize = 20): P {
  const filters = Object.fromEntries(Object.entries(list.filters).map(([k, v]) => {
    if (!DATE_ONLY.test(v)) return [k, v];
    return [k, new Date(`${v}T${k.endsWith("To") ? "23:59:59.999" : "00:00:00"}`).toISOString()];
  }));
  return {
    ...filters,
    ...(list.keyword && { keyword: list.keyword }),
    ...(list.sortBy && { sortBy: list.sortBy, sortDescending: list.sortDescending }),
    page: list.page,
    pageSize,
  } as P;
}

/** Lower case without Vietnamese accents. */
const fold = (v: Value) => String(v ?? "").toLowerCase().normalize("NFD").replace(/\p{M}/gu, "").replace(/đ/g, "d");

function compare(a: Value, b: Value): number {
  if (typeof a === "string" && typeof b === "string") return a.localeCompare(b, "vi", { numeric: true });
  return Number(a) - Number(b);
}

const isEmpty = (v: Value) => v === null || v === undefined || v === "";

/** Keyword, filters and sorting for a list loaded in full. */
export function applyListState<T>(rows: T[], columns: Column<T>[], list: ListState): T[] {
  const filters = columns.flatMap((c) => c.filters ?? []);
  const keyword = fold(list.keyword.trim());

  const result = rows.filter((row) => {
    if (keyword && !filters.some((f) => f.type === "text" && f.value && fold(f.value(row)).includes(keyword))) return false;
    return filters.every((f) => {
      if (!f.value) return true;
      const value = f.value(row);
      if (f.type === "text") return fold(value).includes(fold(list.filters[f.key]?.trim()));
      if (f.type === "select") return !list.filters[f.key] || String(value ?? "") === list.filters[f.key];
      const from = list.filters[`${f.key}From`];
      const to = list.filters[`${f.key}To`];
      if (!from && !to) return true;
      if (isEmpty(value)) return false;
      return (!from || Number(value) >= Number(from)) && (!to || Number(value) <= Number(to));
    });
  });

  const sortValue = columns.find((c) => c.key === list.sortBy)?.sortValue;
  if (!sortValue) return result;
  return result.sort((x, y) => {
    const a = sortValue(x);
    const b = sortValue(y);
    if (isEmpty(a) || isEmpty(b)) return Number(isEmpty(a)) - Number(isEmpty(b)); // empty values last
    return list.sortDescending ? compare(b, a) : compare(a, b);
  });
}

const filterKeys = <T,>(f: ColumnFilter<T>) => (f.type === "number" || f.type === "date" ? [`${f.key}From`, `${f.key}To`] : [f.key]);

/** Filter panel: one field per filterable column, applied together. */
function AdvancedFilters<T>({ id, filters, list }: { id: string; filters: ColumnFilter<T>[]; list: ListController }) {
  const [draft, setDraft] = useState(list.filters);
  const set = (key: string, value: string) => setDraft((d) => ({ ...d, [key]: value }));
  const field = (key: string) => ({
    id: `${id}-${key}`,
    value: draft[key] ?? "",
    onChange: (e: { target: { value: string } }) => set(key, e.target.value),
    className: `${boxInput} [&>option]:bg-surface`,
  });

  return (
    <form
      id={id}
      aria-label="Lọc nâng cao"
      className="mb-4 rounded-xl border border-rim bg-surface p-4"
      onSubmit={(e) => {
        e.preventDefault();
        list.update({ filters: Object.fromEntries(Object.entries(draft).map(([k, v]) => [k, v.trim()]).filter(([, v]) => v)) });
      }}
    >
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {filters.map((f) => {
          if (f.type === "text") {
            return <div key={f.key}><FieldLabel htmlFor={`${id}-${f.key}`}>{f.label}</FieldLabel><input {...field(f.key)} /></div>;
          }
          if (f.type === "select") {
            return (
              <div key={f.key}>
                <FieldLabel htmlFor={`${id}-${f.key}`}>{f.label}</FieldLabel>
                <select {...field(f.key)}>
                  <option value="">Tất cả</option>
                  {f.options?.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
                </select>
              </div>
            );
          }
          const input = f.type === "date" ? { type: "date" } : { type: "number", min: 0, step: "any" };
          return (
            <div key={f.key}>
              <FieldLabel htmlFor={`${id}-${f.key}From`}>{f.label}</FieldLabel>
              <div className="flex items-center gap-2">
                <input {...input} {...field(`${f.key}From`)} aria-label={`${f.label} từ`} placeholder="Từ" />
                <span className="text-dim" aria-hidden>–</span>
                <input {...input} {...field(`${f.key}To`)} aria-label={`${f.label} đến`} placeholder="Đến" />
              </div>
            </div>
          );
        })}
      </div>
      <div className="mt-4 flex justify-end gap-2.5">
        <Button type="button" size="sm" variant="ghost" onClick={() => { setDraft({}); list.update({ filters: {} }); }}>Xóa lọc</Button>
        <Button type="submit" size="sm">Áp dụng</Button>
      </div>
    </form>
  );
}

const showDate = (v: string) => (DATE_ONLY.test(v) ? v.split("-").reverse().join("/") : v);

function filterText<T>(f: ColumnFilter<T>, values: Record<string, string>): string | null {
  if (f.type === "text" || f.type === "select") {
    const value = values[f.key];
    if (!value) return null;
    return f.type === "select" ? f.options?.find((o) => o.value === value)?.label.trim() ?? value : value;
  }
  const from = values[`${f.key}From`];
  const to = values[`${f.key}To`];
  if (!from && !to) return null;
  return [from && `từ ${showDate(from)}`, to && `đến ${showDate(to)}`].filter(Boolean).join(" ");
}

function SortHeader<T>({ column, list }: { column: Column<T>; list: ListController }) {
  const cls = `${th} ${column.align === "right" ? "text-right" : ""}`;
  if (!column.sortable && !column.sortValue) return <th scope="col" className={cls}>{column.header}</th>;
  const active = list.sortBy === column.key;
  const Icon = !active ? ChevronsUpDown : list.sortDescending ? ChevronDown : ChevronUp;
  return (
    <th scope="col" className={cls} aria-sort={active ? (list.sortDescending ? "descending" : "ascending") : undefined}>
      <button
        type="button"
        onClick={() => list.toggleSort(column.key)}
        className="inline-flex cursor-pointer items-center gap-1 whitespace-nowrap uppercase tracking-[inherit] transition-colors hover:text-chalk"
      >
        {column.header}
        <Icon className={`h-3 w-3 ${active ? "text-gold" : "opacity-40"}`} aria-hidden />
      </button>
    </th>
  );
}

const iconLink =
  "flex h-8 w-8 items-center justify-center rounded-lg border border-rim bg-void/60 text-mist transition-all duration-150 hover:border-gold/50 hover:bg-surface-hi hover:text-gold";

/** Icon link styled like IconButton. */
export function IconLink({ href, title, children }: { href: string; title: string; children: React.ReactNode }) {
  return <Link href={href} title={title} aria-label={title} className={iconLink}>{children}</Link>;
}

/** Same as IconLink for a page outside the admin (new tab). */
export function ExternalIconLink({ href, title, children }: { href: string; title: string; children: React.ReactNode }) {
  return <a href={href} target="_blank" rel="noopener noreferrer" title={title} aria-label={title} className={iconLink}>{children}</a>;
}

/** Clicks on controls inside a row, or made while selecting text, do not open the row. */
function openRow(e: React.MouseEvent<HTMLTableRowElement>) {
  if ((e.target as HTMLElement).closest("a, button, input, select, label")) return;
  if (window.getSelection()?.toString()) return;
  e.currentTarget.querySelector<HTMLElement>("[data-open-row]")?.click();
}

/**
 * The admin list: keyword box, advanced column filters, sortable headers, rows opening their details, paging.
 * `data` as PagedResult: the API searches, filters and sorts (see `toQuery`). `data` as array: done here in the browser.
 */
export function ListTable<T extends { id: string }>({
  list, columns, data, loading, error, empty, searchPlaceholder, href, onOpen, openTitle = "Xem chi tiết", actions, rowClassName, toolbar,
}: {
  list: ListController;
  columns: Column<T>[];
  data: PagedResult<T> | T[] | null;
  loading: boolean;
  error?: string | null;
  empty: string;
  /** Omit to hide the keyword box. */
  searchPlaceholder?: string;
  /** Detail page of a row. */
  href?: (row: T) => string;
  /** Opens the details of a row in place (drawer). */
  onOpen?: (row: T) => void;
  openTitle?: string;
  actions?: (row: T) => React.ReactNode;
  rowClassName?: (row: T) => string;
  toolbar?: React.ReactNode;
}) {
  const panelId = useId();
  const [keyword, setKeyword] = useState(list.keyword);
  const [panelOpen, setPanelOpen] = useState(false);
  const filters = columns.flatMap((c) => c.filters ?? []);
  const active = filters.flatMap((f) => {
    const text = filterText(f, list.filters);
    return text ? [{ filter: f, text }] : [];
  });
  const rows = Array.isArray(data) ? applyListState(data, columns, list) : data;
  const openable = Boolean(href || onOpen);

  // The current page no longer exists (its last row was deleted): show the last one.
  const lastPage = data && !Array.isArray(data) ? data.totalPages : 0;
  const pageGone = !loading && lastPage > 0 && list.page > lastPage;
  const goToLastPage = useEffectEvent(() => list.update({ page: lastPage }));
  useEffect(() => { if (pageGone) goToLastPage(); }, [pageGone]);

  const hasActions = openable || Boolean(actions);

  return (
    <>
      <Toolbar>
        {searchPlaceholder && (
          <SearchBox
            value={keyword}
            placeholder={searchPlaceholder}
            onChange={(v) => { setKeyword(v); if (!v && list.keyword) list.update({ keyword: "" }); }}
            onSubmit={() => list.update({ keyword: keyword.trim() })}
          />
        )}
        {filters.length > 0 && (
          <Button type="button" variant="secondary" aria-expanded={panelOpen} aria-controls={panelId} onClick={() => setPanelOpen(!panelOpen)}>
            <SlidersHorizontal className="h-3.5 w-3.5" aria-hidden /> Lọc nâng cao{active.length > 0 && ` (${active.length})`}
          </Button>
        )}
        {toolbar}
      </Toolbar>
      {panelOpen && <AdvancedFilters key={JSON.stringify(list.filters)} id={panelId} filters={filters} list={list} />}
      {active.length > 0 && (
        <ul className="mb-4 flex flex-wrap gap-2" aria-label="Điều kiện đang lọc">
          {active.map(({ filter, text }) => (
            <li key={filter.key} className="inline-flex items-center gap-1.5 rounded-full border border-gold/35 bg-gold-ghost px-3 py-1 text-xs text-chalk">
              {filter.label}: {text}
              <button
                type="button"
                aria-label={`Bỏ lọc ${filter.label}`}
                className="cursor-pointer text-mist hover:text-chalk"
                onClick={() => {
                  const removed = filterKeys(filter);
                  list.update({ filters: Object.fromEntries(Object.entries(list.filters).filter(([k]) => !removed.includes(k))) });
                }}
              >
                <X className="h-3 w-3" />
              </button>
            </li>
          ))}
        </ul>
      )}
      {error && <p className="mb-4 text-sm text-danger">{error}</p>}
      <DataTable
        colSpan={columns.length + (hasActions ? 1 : 0)}
        data={rows}
        loading={loading}
        empty={active.length > 0 || list.keyword ? "Không có mục nào khớp điều kiện tìm kiếm." : empty}
        onPage={(page) => list.update({ page })}
        head={<>
          {columns.map((c) => <SortHeader key={c.key} column={c} list={list} />)}
          {hasActions && <th scope="col" className={`${th} text-right`}>Thao tác</th>}
        </>}
        rows={(items) => items.map((row) => (
          <tr
            key={row.id}
            onClick={openable ? openRow : undefined}
            className={`border-b border-rim/50 transition-colors hover:bg-surface-hi ${openable ? "cursor-pointer" : ""} ${rowClassName?.(row) ?? ""}`}
          >
            {columns.map((c) => (
              <td key={c.key} className={`${td} ${c.align === "right" ? "text-right" : ""} ${c.className ?? "text-xs text-mist"}`}>{c.cell(row)}</td>
            ))}
            {hasActions && (
              <td className={td}>
                <div className="flex justify-end gap-1">
                  {href ? (
                    <Link href={href(row)} data-open-row title={openTitle} aria-label={openTitle} className={iconLink}><Eye className="h-3.5 w-3.5" /></Link>
                  ) : onOpen ? (
                    <button type="button" data-open-row title={openTitle} aria-label={openTitle} onClick={() => onOpen(row)} className={`${iconLink} cursor-pointer`}>
                      <Eye className="h-3.5 w-3.5" />
                    </button>
                  ) : null}
                  {actions?.(row)}
                </div>
              </td>
            )}
          </tr>
        ))}
      />
    </>
  );
}

// ---- Columns and options shared by several lists

export const PUBLISH_OPTIONS: FilterOption[] = [{ value: "Published", label: "Đã xuất bản" }, { value: "Draft", label: "Nháp" }];

export function ActiveTag({ active, offLabel = "Tắt" }: { active: boolean; offLabel?: string }) {
  return active ? <span className="text-ok">Đang bật</span> : <span className="text-dim">{offLabel}</span>;
}

/** "Thứ tự" and on/off columns of the home-page and project settings lists. */
export function orderAndActiveColumns<T extends { sortOrder: number; isActive: boolean }>(activeLabel = "Hiển thị", offLabel = "Tắt"): Column<T>[] {
  return [
    {
      key: "sortOrder", header: "Thứ tự", align: "right", cell: (r) => r.sortOrder, sortValue: (r) => r.sortOrder,
      filters: [{ key: "sortOrder", label: "Thứ tự", type: "number", value: (r) => r.sortOrder }],
    },
    {
      key: "isActive", header: activeLabel, className: "text-xs", sortValue: (r) => r.isActive,
      cell: (r) => <ActiveTag active={r.isActive} offLabel={offLabel} />,
      filters: [{
        key: "isActive", label: activeLabel, type: "select", value: (r) => r.isActive,
        options: [{ value: "true", label: "Đang bật" }, { value: "false", label: offLabel }],
      }],
    },
  ];
}

export const AREA_RANGE_COLUMNS: Column<AdminProjectAreaRange>[] = [
  {
    key: "minSqm", header: "Khoảng diện tích", className: "text-sm text-chalk", cell: (r) => formatAreaRange(r.minSqm, r.maxSqm), sortValue: (r) => r.minSqm,
    filters: [
      { key: "minSqm", label: "Giới hạn dưới (m²)", type: "number", value: (r) => r.minSqm },
      { key: "maxSqm", label: "Giới hạn trên (m²)", type: "number", value: (r) => r.maxSqm },
    ],
  },
  ...orderAndActiveColumns<AdminProjectAreaRange>("Bộ lọc", "Đã ẩn"),
];
