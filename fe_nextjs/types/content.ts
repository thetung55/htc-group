// Public content API shapes (ProjectCore /api/public/*). Enums arrive as strings.

export type PostType = "Project" | "Design" | "News" | "Policy" | "Other";
export type ProjectKind = "Project" | "Design";
export type DownloadFileType = string; // "Pdf", "Video", "Image", "Document", ...

export interface CategoryRef {
  id: string;
  name: string;
  slug: string;
}

export interface Category {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  parentId: string | null;
  sortOrder: number;
  imageUrl: string | null;
  itemCount: number;
}

export interface ProductListItem {
  id: string;
  name: string;
  slug: string;
  coverUrl: string | null;
  shortDescription: string | null;
  publishedAt: string | null;
  categories: CategoryRef[];
}

export interface ProductDetail {
  id: string;
  name: string;
  slug: string;
  shortDescription: string | null;
  contentHtml: string | null;
  coverUrl: string | null;
  publishedAt: string | null;
  seoTitle: string | null;
  seoDescription: string | null;
  categories: CategoryRef[];
  images: { mediaId: string; url: string; sortOrder: number }[];
  specs: { label: string | null; value: string }[];
}

export interface PostListItem {
  id: string;
  title: string;
  slug: string;
  type: PostType;
  excerpt: string | null;
  coverUrl: string | null;
  viewCount: number;
  publishedAt: string | null;
  categories: CategoryRef[];
}

export interface PostLink {
  title: string;
  slug: string;
}

export interface PostDetail extends PostListItem {
  contentHtml: string | null;
  seoTitle: string | null;
  seoDescription: string | null;
  previous: PostLink | null;
  next: PostLink | null;
}

export interface ProjectTypeRef {
  id: string;
  name: string;
  slug: string;
}

export interface ProjectAreaRangeRef {
  id: string;
  minSqm: number;
  maxSqm: number;
}

export interface PublicProjectAreaRange {
  id: string;
  minSqm: number;
  maxSqm: number;
  sortOrder: number;
}

export interface PublicProjectTypeFilter {
  id: string;
  name: string;
  slug: string;
  sortOrder: number;
  areaRanges: PublicProjectAreaRange[];
}

export interface ProjectListItem {
  id: string;
  title: string;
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
  publishedAt: string | null;
  updatedDate: string | null;
}

export interface ProjectLink {
  title: string;
  slug: string;
}

export interface ProjectDetail extends ProjectListItem {
  contentHtml: string | null;
  seoTitle: string | null;
  seoDescription: string | null;
  previous: ProjectLink | null;
  next: ProjectLink | null;
}

export interface PublicDownloadFile {
  id: string;
  title: string;
  slug: string;
  coverUrl: string | null;
  fileType: DownloadFileType;
  fileSizeBytes: number | null;
  downloadCount: number;
  hasFile: boolean;
  categories: CategoryRef[];
}

export interface Banner {
  id: string;
  imageUrl: string | null;
  title: string | null;
  linkUrl: string | null;
  sortOrder: number;
}

export interface Video {
  id: string;
  title: string;
  videoUrl: string | null;
  thumbnailUrl: string | null;
  sortOrder: number;
}

export interface Partner {
  id: string;
  name: string;
  logoMediaId: string;
  logoUrl: string | null;
  websiteUrl: string | null;
  sortOrder: number;
  isActive: boolean;
}

export interface Testimonial {
  id: string;
  authorName: string;
  roleOrCompany: string | null;
  avatarMediaId: string | null;
  avatarUrl: string | null;
  quote: string;
  sortOrder: number;
  isActive: boolean;
}

export interface HomeContentData {
  partners: Partner[];
  testimonials: Testimonial[];
}

export interface SiteAppearance {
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

export interface SearchResultItem {
  type: "product" | "post" | "project";
  title: string;
  slug: string;
  excerpt: string | null;
  coverUrl: string | null;
  publishedAt: string | null;
}
