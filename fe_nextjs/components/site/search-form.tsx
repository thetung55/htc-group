import { Search } from "lucide-react";

/** GET /?s=… — same URL as the original WordPress search (Q-025). */
export function SearchForm({ defaultValue = "", className = "", autoFocus = false }: {
  defaultValue?: string;
  className?: string;
  autoFocus?: boolean;
}) {
  return (
    <form action="/" method="get" role="search" className={`relative ${className}`}>
      <input
        aria-label="Tìm kiếm cho:"
        type="search"
        name="s"
        defaultValue={defaultValue}
        placeholder="Tìm kiếm …"
        required
        maxLength={200}
        autoFocus={autoFocus}
        className="w-full rounded-full border border-site-line bg-site-surface/60 py-2 pl-4 pr-10 text-sm text-site-text placeholder:text-site-muted focus:border-site-accent focus:outline-none"
      />
      <button type="submit" aria-label="Tìm kiếm" className="absolute right-3 top-1/2 -translate-y-1/2 text-site-text hover:text-site-accent">
        <Search size={16} />
      </button>
    </form>
  );
}
