import api from "@/lib/api";
import type { ApiResponse, PagedResult } from "@/types/api";
import type {
  AdminBanner, AdminCategory, AdminDownloadFile, AdminPartner, AdminPostDetail, AdminPostListItem, AdminProductDetail,
  AdminProductListItem, AdminProjectAreaRange, AdminProjectDetail, AdminProjectListItem, AdminProjectType,
  AdminSiteAppearance, AdminTestimonial, AdminVideo, CategoryKind, ContactMessage, ContactMessageStatus, DownloadFileInput,
  FacebookImportStatus, FacebookPostImport,
  MediaItem, PostInput, ProductInput, ProjectInput, PublishStatus, SaveBanner, SaveCategory, SavePartner,
  AdminSystemSettings, SaveProjectAreaRange, SaveProjectType, SaveSiteAppearance, SaveSystemSettings, SaveTestimonial, SaveVideo,
} from "@/types/admin-content";
import type { PostType, ProjectKind } from "@/types/content";

type Params = Record<string, string | number | boolean | undefined | null>;

/** Drops empty values so the API applies its defaults. */
const clean = (p: Params) =>
  Object.fromEntries(Object.entries(p).filter(([, v]) => v !== undefined && v !== null && v !== ""));

const get = async <T,>(url: string, params: Params = {}) =>
  (await api.get<ApiResponse<T>>(url, { params: clean(params) })).data;
const post = async <T,>(url: string, body?: unknown) => (await api.post<ApiResponse<T>>(url, body)).data;
const put = async (url: string, body: unknown) => (await api.put<ApiResponse>(url, body)).data;
const patch = async (url: string, body: unknown) => (await api.patch<ApiResponse>(url, body)).data;
const del = async (url: string) => (await api.delete<ApiResponse>(url)).data;

/** Same base for Create/Update/Delete/GetById on a REST resource. */
function crud<TDetail, TInput>(base: string) {
  return {
    getById: (id: string) => get<TDetail>(`${base}/${id}`),
    create: (body: TInput) => post<{ id: string }>(base, body),
    update: (id: string, body: TInput) => put(`${base}/${id}`, body),
    remove: (id: string) => del(`${base}/${id}`),
  };
}

export interface ContentListParams extends Params {
  keyword?: string;
  categoryId?: string;
  publishStatus?: PublishStatus;
  sortBy?: string;
  sortDescending?: boolean;
  page?: number;
  pageSize?: number;
}

const categoryBase: Record<CategoryKind, string> = {
  product: "/api/admin/product-categories",
  post: "/api/admin/post-categories",
  download: "/api/admin/download-categories",
};

export const productAdmin = {
  ...crud<AdminProductDetail, ProductInput>("/api/admin/products"),
  list: (p: ContentListParams & { showOnHome?: boolean }) => get<PagedResult<AdminProductListItem>>("/api/admin/products", p),
  setShowOnHome: (id: string, showOnHome: boolean) => patch(`/api/admin/products/${id}/show-on-home`, { showOnHome }),
};

export const postAdmin = {
  ...crud<AdminPostDetail, PostInput>("/api/admin/posts"),
  list: (p: ContentListParams & { type?: PostType }) => get<PagedResult<AdminPostListItem>>("/api/admin/posts", p),
};

export const projectAdmin = {
  ...crud<AdminProjectDetail, ProjectInput>("/api/admin/projects"),
  list: (p: ContentListParams & { kind?: ProjectKind; projectTypeId?: string }) =>
    get<PagedResult<AdminProjectListItem>>("/api/admin/projects", p),
};

export const projectTypeAdmin = {
  ...crud<AdminProjectType, SaveProjectType>("/api/admin/project-types"),
  list: () => get<AdminProjectType[]>("/api/admin/project-types"),
};

export const projectAreaRangeAdmin = {
  ...crud<AdminProjectAreaRange, SaveProjectAreaRange>("/api/admin/project-area-ranges"),
  list: (projectTypeId?: string) => get<AdminProjectAreaRange[]>("/api/admin/project-area-ranges", { projectTypeId }),
};

export const downloadAdmin = {
  ...crud<AdminDownloadFile, DownloadFileInput>("/api/admin/download-files"),
  list: (p: ContentListParams) => get<PagedResult<AdminDownloadFile>>("/api/admin/download-files", p),
};

export const categoryAdmin = (kind: CategoryKind) => ({
  ...crud<AdminCategory, SaveCategory>(categoryBase[kind]),
  list: () => get<AdminCategory[]>(categoryBase[kind]),
});

export const mediaAdmin = {
  list: (p: { keyword?: string; mimeTypePrefix?: string; page?: number; pageSize?: number }) =>
    get<PagedResult<MediaItem>>("/api/admin/media", p),
  upload: async (file: File, altText?: string, onProgress?: (percent: number) => void) => {
    const form = new FormData();
    form.append("file", file);
    if (altText) form.append("altText", altText);
    const res = await api.post<ApiResponse<MediaItem>>("/api/admin/media", form, {
      headers: { "Content-Type": "multipart/form-data" },
      onUploadProgress: (e) => e.total && onProgress?.(Math.round((e.loaded / e.total) * 100)),
    });
    return res.data;
  },
  updateAlt: (id: string, altText: string | null) => put(`/api/admin/media/${id}`, { altText }),
  /** Refused with error 2303 while content uses the file, unless `force`. */
  remove: (id: string, force = false) => del(`/api/admin/media/${id}${force ? "?force=true" : ""}`),
};

export const bannerAdmin = {
  list: () => get<AdminBanner[]>("/api/admin/banners"),
  create: (b: SaveBanner) => post<{ id: string }>("/api/admin/banners", b),
  update: (id: string, b: SaveBanner) => put(`/api/admin/banners/${id}`, b),
  remove: (id: string) => del(`/api/admin/banners/${id}`),
};

export const videoAdmin = {
  list: () => get<AdminVideo[]>("/api/admin/videos"),
  create: (v: SaveVideo) => post<{ id: string }>("/api/admin/videos", v),
  update: (id: string, v: SaveVideo) => put(`/api/admin/videos/${id}`, v),
  remove: (id: string) => del(`/api/admin/videos/${id}`),
};

export const partnerAdmin = {
  list: () => get<AdminPartner[]>("/api/admin/partners"),
  create: (p: SavePartner) => post<{ id: string }>("/api/admin/partners", p),
  update: (id: string, p: SavePartner) => put(`/api/admin/partners/${id}`, p),
  remove: (id: string) => del(`/api/admin/partners/${id}`),
};

export const testimonialAdmin = {
  list: () => get<AdminTestimonial[]>("/api/admin/testimonials"),
  create: (t: SaveTestimonial) => post<{ id: string }>("/api/admin/testimonials", t),
  update: (id: string, t: SaveTestimonial) => put(`/api/admin/testimonials/${id}`, t),
  remove: (id: string) => del(`/api/admin/testimonials/${id}`),
};

export const siteAppearanceAdmin = {
  get: () => get<AdminSiteAppearance>("/api/admin/site-appearance"),
  update: (a: SaveSiteAppearance) => put("/api/admin/site-appearance", a),
};

export const systemSettingsAdmin = {
  get: () => get<AdminSystemSettings>("/api/admin/system-settings"),
  update: (s: SaveSystemSettings) => put("/api/admin/system-settings", s),
};

export const contactAdmin = {
  list: (p: Params & { messageStatus?: ContactMessageStatus }) =>
    get<PagedResult<ContactMessage>>("/api/admin/contact-messages", p),
  getById: (id: string) => get<ContactMessage>(`/api/admin/contact-messages/${id}`),
  setStatus: (id: string, messageStatus: ContactMessageStatus) =>
    patch(`/api/admin/contact-messages/${id}/status`, { messageStatus }),
};

export const facebookImportAdmin = {
  list: (p: Params & { importStatus?: FacebookImportStatus; onlyErrors?: boolean }) =>
    get<PagedResult<FacebookPostImport>>("/api/admin/facebook-post-imports", p),
  retry: (id: string) => post<null>(`/api/admin/facebook-post-imports/${id}/retry`),
};

export type TranslationResource =
  | "project"
  | "post"
  | "product"
  | "projectType"
  | "productCategory"
  | "postCategory"
  | "downloadCategory"
  | "download"
  | "banner"
  | "video"
  | "testimonial";

export const translationAdmin = {
  preview: (body: { resource: TranslationResource; id?: string | null; fields: Record<string, string> }) =>
    post<{ fields: Record<string, string> }>("/api/admin/translations/preview", body),
};
