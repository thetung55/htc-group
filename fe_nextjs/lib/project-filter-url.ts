import type { PublicProjectAreaRange, PublicProjectTypeFilter } from "@/types/content";

export interface ResolvedProjectFilter {
  type?: string;
  range?: string;
  page: number;
  selectedType?: PublicProjectTypeFilter;
  selectedRange?: PublicProjectAreaRange;
  needsRedirect: boolean;
  canonicalUrl: string;
}

export function buildProjectListUrl(
  params: { type?: string; range?: string; page?: number },
  basePath = "/du-an/",
): string {
  const qs = new URLSearchParams();
  if (params.type) qs.set("type", params.type);
  if (params.type && params.range) qs.set("range", params.range);
  if (params.page && params.page > 1) qs.set("page", String(params.page));
  const query = qs.toString();
  return query ? `${basePath}?${query}` : basePath;
}

const firstParam = (v: string | string[] | undefined): string | undefined =>
  Array.isArray(v) ? v[0] : v;

/**
 * Validates raw ?type=&range=&page= query params against active public project filters.
 * Drops hidden/deleted/mismatched selections, keeps still-valid ones, and resets to page 1 when anything invalid was dropped.
 */
export function resolveProjectFilterParams(
  raw: { type?: string | string[]; range?: string | string[]; page?: string | string[] },
  filters: PublicProjectTypeFilter[],
  basePath = "/du-an/",
): ResolvedProjectFilter {
  const rawType = firstParam(raw.type)?.trim() || undefined;
  const rawRange = firstParam(raw.range)?.trim() || undefined;
  const rawPage = firstParam(raw.page)?.trim() || undefined;

  let needsRedirect = false;

  let selectedType: PublicProjectTypeFilter | undefined;
  if (rawType) {
    selectedType = filters.find((f) => f.slug.toLowerCase() === rawType.toLowerCase());
    if (!selectedType) needsRedirect = true;
    else if (selectedType.slug !== rawType) needsRedirect = true;
  }

  let selectedRange: PublicProjectAreaRange | undefined;
  if (rawRange) {
    if (!selectedType) {
      needsRedirect = true;
    } else {
      selectedRange = selectedType.areaRanges.find((r) => r.id.toLowerCase() === rawRange.toLowerCase());
      if (!selectedRange) needsRedirect = true;
      else if (selectedRange.id !== rawRange) needsRedirect = true;
    }
  }

  let page = 1;
  if (rawPage !== undefined) {
    if (!/^\d{1,6}$/.test(rawPage) || Number(rawPage) < 1) {
      needsRedirect = true;
      page = 1;
    } else {
      page = Number(rawPage);
      if (page === 1) needsRedirect = true;
    }
  }

  // Whenever any filter selection was invalid/dropped, reset back to page 1.
  if (needsRedirect && (rawType !== selectedType?.slug || rawRange !== selectedRange?.id)) {
    page = 1;
  }

  const type = selectedType?.slug;
  const range = selectedRange?.id;

  return {
    type,
    range,
    page,
    selectedType,
    selectedRange,
    needsRedirect,
    canonicalUrl: buildProjectListUrl({ type, range, page }, basePath),
  };
}

export function formatAreaNumber(value: number, locale: "vi" | "en" = "vi"): string {
  return new Intl.NumberFormat(locale === "en" ? "en-US" : "vi-VN", {
    maximumFractionDigits: 2,
  }).format(value);
}

export function formatAreaSqm(value: number, locale: "vi" | "en" = "vi"): string {
  return `${formatAreaNumber(value, locale)} m²`;
}

/** Upper bound the backend uses for an open-ended range (ProjectAreaRange.OpenEndedMaxSqm). */
export const OPEN_ENDED_MAX_SQM = 100_000;

export function formatAreaRange(minSqm: number, maxSqm: number, locale: "vi" | "en" = "vi"): string {
  if (maxSqm >= OPEN_ENDED_MAX_SQM) {
    return `${locale === "en" ? "Over" : "Trên"} ${formatAreaNumber(minSqm, locale)} m²`;
  }
  return `${formatAreaNumber(minSqm, locale)}–${formatAreaNumber(maxSqm, locale)} m²`;
}
