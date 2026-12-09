import { SearchForm } from "./search-form";
import { ButtonLink } from "./ui";

/** PAGE-020 — the original 404 was empty; this one offers search and a way back (FR-071). */
export function NotFoundContent() {
  return (
    <div className="site-container py-24 text-center">
      <p className="text-[96px] font-bold leading-none text-site-accent">404</p>
      <h1 className="mt-4 text-2xl font-bold text-white">Không tìm thấy trang này</h1>
      <p className="mt-3 text-site-muted">Trang bạn tìm không tồn tại hoặc đã bị gỡ bỏ.</p>
      <SearchForm className="mx-auto mt-8 max-w-md" />
      <div className="mt-8 flex flex-wrap justify-center gap-3">
        <ButtonLink href="/">Về trang chủ</ButtonLink>
        <ButtonLink href="/category/du-an/" variant="light">Xem dự án</ButtonLink>
      </div>
    </div>
  );
}
