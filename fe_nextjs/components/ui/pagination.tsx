"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";

interface PaginationProps {
  pageIndex: number;
  totalPages: number;
  hasPreviousPage: boolean;
  hasNextPage: boolean;
  onPageChange: (page: number) => void;
}

export function Pagination({
  pageIndex,
  totalPages,
  hasPreviousPage,
  hasNextPage,
  onPageChange,
}: PaginationProps) {
  if (totalPages <= 1) return null;

  const pages: number[] = [];
  const start = Math.max(1, pageIndex - 2);
  const end = Math.min(totalPages, pageIndex + 2);
  for (let i = start; i <= end; i++) pages.push(i);

  const btnBase =
    "inline-flex h-8 min-w-8 items-center justify-center rounded-lg border px-2 text-xs font-medium transition-colors duration-150 cursor-pointer";

  return (
    <div className="flex items-center gap-1.5">
      <button
        type="button"
        aria-label="Trang trước"
        disabled={!hasPreviousPage}
        onClick={() => onPageChange(pageIndex - 1)}
        className={`${btnBase} border-rim bg-surface text-mist hover:border-rim-hi hover:text-chalk disabled:cursor-not-allowed disabled:opacity-35`}
      >
        <ChevronLeft className="h-3.5 w-3.5" />
      </button>

      {start > 1 && (
        <>
          <button
            type="button"
            onClick={() => onPageChange(1)}
            className={`${btnBase} border-rim bg-surface text-mist hover:border-rim-hi hover:text-chalk`}
          >
            1
          </button>
          {start > 2 && (
            <span className="flex h-8 w-6 items-center justify-center text-xs text-ash">···</span>
          )}
        </>
      )}

      {pages.map((page) => (
        <button
          key={page}
          type="button"
          aria-current={page === pageIndex ? "page" : undefined}
          onClick={() => onPageChange(page)}
          className={`${btnBase} ${
            page === pageIndex
              ? "border-gold bg-gold font-semibold text-[#041019] shadow-[0_0_14px_-4px_rgba(0,205,255,0.7)]"
              : "border-rim bg-surface text-mist hover:border-rim-hi hover:text-chalk"
          }`}
        >
          {page}
        </button>
      ))}

      {end < totalPages && (
        <>
          {end < totalPages - 1 && (
            <span className="flex h-8 w-6 items-center justify-center text-xs text-ash">···</span>
          )}
          <button
            type="button"
            onClick={() => onPageChange(totalPages)}
            className={`${btnBase} border-rim bg-surface text-mist hover:border-rim-hi hover:text-chalk`}
          >
            {totalPages}
          </button>
        </>
      )}

      <button
        type="button"
        aria-label="Trang sau"
        disabled={!hasNextPage}
        onClick={() => onPageChange(pageIndex + 1)}
        className={`${btnBase} border-rim bg-surface text-mist hover:border-rim-hi hover:text-chalk disabled:cursor-not-allowed disabled:opacity-35`}
      >
        <ChevronRight className="h-3.5 w-3.5" />
      </button>
    </div>
  );
}
