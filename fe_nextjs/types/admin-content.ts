// Admin content API shapes (ProjectCore /api/admin/*). Enums arrive as strings and are accepted as strings.
import type { CategoryRef, PostType, ProjectAreaRangeRef, ProjectKind, ProjectTypeRef } from "./content";

export type PublishStatus = "Draft" | "Published";
export type ContactMessageStatus = "New" | "Read" | "Handled";
export type DownloadFileType =
  | "Pdf" | "Doc" | "Docx" | "Xls" | "Xlsx" | "Ppt" | "Pptx" | "Zip" | "Rar" | "Exe" | "Mp4" | "Avi" | "Other";
export type CategoryKind = "product" | "post" | "download";

export interface MediaItem {
  id: string;
  fileName: string;
  url: string;
  mimeType: string;
  sizeBytes: number;
  altText: string | null;
  createdDate: string;
}

export interface AdminCategory {
  id: string;
  name: string;
  nameEn?: string | null;
  slug: string;
  description: string | null;
  descriptionEn?: string | null;
  parentId: string | null;
  sortOrder: number;
  imageMediaId: string | null;
  imageUrl: string | null;
  itemCount: number;
}

export interface SaveCategory {
  name: string;
  nameEn?: string | null;
  slug?: string | null;
  description?: string | null;
  descriptionEn?: string | null;
  parentId?: string | null;
  sortOrder: number;
  imageMediaId?: string | null;
}

export interface AdminProductListItem {
  id: string;
  name: string;
  nameEn?: string | null;
  slug: string;
  coverUrl: string | null;
  showOnHome: boolean;
  publishStatus: PublishStatus;
  publishedAt: string | null;
  updatedDate: string | null;
  categories: CategoryRef[];
}

export interface Spec {
  label: string | null;
  value: string;
  labelEn?: string | null;
  valueEn?: string | null;
}

export interface AdminProductDetail {
  id: string;
  name: string;
  nameEn?: string | null;
  slug: string;
  shortDescription: string | null;
  shortDescriptionEn?: string | null;
  contentHtml: string | null;
  contentHtmlEn?: string | null;
  coverMediaId: string | null;
  coverUrl: string | null;
  showOnHome: boolean;
  sortOrder: number;
  publishStatus: PublishStatus;
  publishedAt: string | null;
  seoTitle: string | null;
  seoTitleEn?: string | null;
  seoDescription: string | null;
  seoDescriptionEn?: string | null;
  categories: CategoryRef[];
  images: { mediaId: string; url: string; sortOrder: number }[];
  specs: Spec[];
}

export interface ProductInput {
  name: string;
  nameEn?: string | null;
  slug?: string | null;
  shortDescription?: string | null;
  shortDescriptionEn?: string | null;
  contentHtml?: string | null;
  contentHtmlEn?: string | null;
  coverMediaId?: string | null;
  imageMediaIds: string[];
  categoryIds: string[];
  specs: Spec[];
  showOnHome: boolean;
  sortOrder: number;
  publish: boolean;
  publishedAt?: string | null;
  seoTitle?: string | null;
  seoTitleEn?: string | null;
  seoDescription?: string | null;
  seoDescriptionEn?: string | null;
}

export interface AdminPostListItem {
  id: string;
  title: string;
  titleEn?: string | null;
  slug: string;
  type: PostType;
  excerpt: string | null;
  coverUrl: string | null;
  isSticky: boolean;
  viewCount: number;
  publishStatus: PublishStatus;
  publishedAt: string | null;
  updatedDate: string | null;
  categories: CategoryRef[];
}

export interface AdminPostDetail extends AdminPostListItem {
  createdDate: string;
  excerptEn?: string | null;
  contentHtml: string | null;
  contentHtmlEn?: string | null;
  coverMediaId: string | null;
  seoTitle: string | null;
  seoTitleEn?: string | null;
  seoDescription: string | null;
  seoDescriptionEn?: string | null;
}

export interface PostInput {
  title: string;
  titleEn?: string | null;
  slug?: string | null;
  type: PostType;
  excerpt?: string | null;
  excerptEn?: string | null;
  contentHtml?: string | null;
  contentHtmlEn?: string | null;
  coverMediaId?: string | null;
  categoryIds: string[];
  isSticky: boolean;
  publish: boolean;
  publishedAt?: string | null;
  seoTitle?: string | null;
  seoTitleEn?: string | null;
  seoDescription?: string | null;
  seoDescriptionEn?: string | null;
}

export interface AdminProjectType {
  id: string;
  name: string;
  nameEn?: string | null;
  slug: string;
  sortOrder: number;
  isActive: boolean;
  projectCount: number;
  areaRangeCount: number;
}

export interface SaveProjectType {
  name: string;
  nameEn?: string | null;
  slug?: string | null;
  sortOrder: number;
  isActive: boolean;
}

export interface AdminProjectAreaRange {
  id: string;
  projectTypeId: string;
  projectTypeName: string;
  projectTypeSlug: string;
  minSqm: number;
  maxSqm: number;
  sortOrder: number;
  isActive: boolean;
}

export interface SaveProjectAreaRange {
  projectTypeId: string;
  minSqm: number;
  maxSqm: number;
  sortOrder: number;
  isActive: boolean;
}

export interface AdminProjectListItem {
  id: string;
  title: string;
  titleEn?: string | null;
  slug: string;
  kind: ProjectKind;
  excerpt: string | null;
  coverUrl: string | null;
  projectTypeId: string | null;
  projectType: ProjectTypeRef | null;
  projectAreaRangeId?: string | null;
  projectAreaRange?: ProjectAreaRangeRef | null;
  areaSqm: number | null;
  isSticky: boolean;
  viewCount: number;
  publishStatus: PublishStatus;
  publishedAt: string | null;
  updatedDate: string | null;
}

export interface AdminProjectDetail extends AdminProjectListItem {
  createdDate: string;
  excerptEn?: string | null;
  contentHtml: string | null;
  contentHtmlEn?: string | null;
  coverMediaId: string | null;
  seoTitle: string | null;
  seoTitleEn?: string | null;
  seoDescription: string | null;
  seoDescriptionEn?: string | null;
}

export interface ProjectInput {
  title: string;
  titleEn?: string | null;
  slug?: string | null;
  kind: ProjectKind;
  excerpt?: string | null;
  excerptEn?: string | null;
  contentHtml?: string | null;
  contentHtmlEn?: string | null;
  coverMediaId?: string | null;
  projectTypeId?: string | null;
  projectAreaRangeId?: string | null;
  areaSqm?: number | null;
  isSticky: boolean;
  publish: boolean;
  publishedAt?: string | null;
  seoTitle?: string | null;
  seoTitleEn?: string | null;
  seoDescription?: string | null;
  seoDescriptionEn?: string | null;
}

export interface AdminDownloadFile {
  id: string;
  title: string;
  titleEn?: string | null;
  slug: string;
  coverMediaId: string | null;
  coverUrl: string | null;
  fileMediaId: string | null;
  externalUrl: string | null;
  fileUrl: string | null;
  fileType: DownloadFileType;
  fileSizeBytes: number | null;
  downloadCount: number;
  sortOrder: number;
  publishStatus: PublishStatus;
  publishedAt: string | null;
  categories: CategoryRef[];
  createdDate: string;
  updatedDate: string | null;
}

export interface DownloadFileInput {
  title: string;
  titleEn?: string | null;
  slug?: string | null;
  coverMediaId?: string | null;
  fileMediaId?: string | null;
  externalUrl?: string | null;
  fileType?: DownloadFileType | null;
  categoryIds: string[];
  sortOrder: number;
  publish: boolean;
  publishedAt?: string | null;
}

export interface AdminBanner {
  id: string;
  /** Null after its image was force-deleted from the media library. */
  mediaId: string | null;
  imageUrl: string | null;
  title: string | null;
  titleEn?: string | null;
  linkUrl: string | null;
  sortOrder: number;
  isActive: boolean;
}

export interface SaveBanner {
  mediaId: string;
  title?: string | null;
  titleEn?: string | null;
  linkUrl?: string | null;
  sortOrder: number;
  isActive: boolean;
}

export interface AdminVideo {
  id: string;
  title: string;
  titleEn?: string | null;
  videoMediaId: string | null;
  videoUrl: string | null;
  thumbnailMediaId: string | null;
  thumbnailUrl: string | null;
  sortOrder: number;
  isActive: boolean;
}

export interface SaveVideo {
  title: string;
  titleEn?: string | null;
  videoMediaId: string | null;
  externalUrl?: string | null;
  thumbnailMediaId?: string | null;
  sortOrder: number;
  isActive: boolean;
}

export interface AdminPartner {
  id: string;
  name: string;
  /** Null after its logo was force-deleted from the media library. */
  logoMediaId: string | null;
  logoUrl: string | null;
  websiteUrl: string | null;
  sortOrder: number;
  isActive: boolean;
}

export interface SavePartner {
  name: string;
  logoMediaId: string;
  websiteUrl?: string | null;
  sortOrder: number;
  isActive: boolean;
}

export interface AdminTestimonial {
  id: string;
  authorName: string;
  roleOrCompany: string | null;
  roleOrCompanyEn?: string | null;
  avatarMediaId: string | null;
  avatarUrl: string | null;
  quote: string;
  quoteEn?: string | null;
  sortOrder: number;
  isActive: boolean;
}

export interface SaveTestimonial {
  authorName: string;
  roleOrCompany?: string | null;
  roleOrCompanyEn?: string | null;
  avatarMediaId?: string | null;
  quote: string;
  quoteEn?: string | null;
  sortOrder: number;
  isActive: boolean;
}

export interface AdminSiteAppearance {
  lightLogoMediaId: string | null;
  lightLogoUrl: string | null;
  darkLogoMediaId: string | null;
  darkLogoUrl: string | null;
  fontFamily: string;
  lightPrimaryColor: string;
  lightBackgroundColor: string;
  lightTextColor: string;
  darkPrimaryColor: string;
  darkBackgroundColor: string;
  darkTextColor: string;
  supportedFonts: string[];
}

export interface SaveSiteAppearance {
  lightLogoMediaId?: string | null;
  darkLogoMediaId?: string | null;
  fontFamily: string;
  lightPrimaryColor: string;
  lightBackgroundColor: string;
  lightTextColor: string;
  darkPrimaryColor: string;
  darkBackgroundColor: string;
  darkTextColor: string;
}

/** System-wide settings (Cấu hình hệ thống). */
export interface AdminSystemSettings {
  /** Publish the news created from a fanpage post right away; posts without text stay drafts anyway. */
  facebookAutoPublish: boolean;
  updatedDate: string | null;
  updatedBy: string | null;
}

export interface SaveSystemSettings {
  facebookAutoPublish: boolean;
}

export type FacebookImportStatus = "Pending" | "Completed" | "Failed";

/** A fanpage post received by webhook; becomes a draft news post. */
export interface FacebookPostImport {
  id: string;
  facebookPostId: string;
  importStatus: FacebookImportStatus;
  receivedAt: string;
  failedAttempts: number;
  /** Null when no further attempt is planned. */
  nextAttemptAt: string | null;
  lastError: string | null;
  completedAt: string | null;
  /** Null until the draft exists, or when it was deleted afterwards. */
  postId: string | null;
  postTitle: string | null;
}

export interface ContactMessage {
  id: string;
  fullName: string;
  email: string;
  phone: string | null;
  company: string | null;
  message: string | null;
  messageStatus: ContactMessageStatus;
  sourcePage: string | null;
  createdDate: string;
  updatedDate: string | null;
}
