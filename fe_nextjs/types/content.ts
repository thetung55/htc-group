// Public content API shapes (ProjectCore /api/public/*). Enums arrive as strings.

export type PostType = "Project" | "Design" | "News" | "Policy" | "Other";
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

export interface SearchResultItem {
  type: "product" | "post";
  title: string;
  slug: string;
  excerpt: string | null;
  coverUrl: string | null;
  publishedAt: string | null;
}
