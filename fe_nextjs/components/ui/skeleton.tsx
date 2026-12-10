"use client";

/** Skeleton pulse block — matches Raven Black Obsidian Console */
export function Skeleton({ className = "" }: { className?: string }) {
  return <div className={`animate-pulse rounded-md bg-surface-hi ${className}`} />;
}

/** Full-width skeleton row for tables */
export function TableRowSkeleton({ cols = 5 }: { cols?: number }) {
  return (
    <tr className="border-b border-rim/70">
      {Array.from({ length: cols }).map((_, i) => (
        <td key={i} className="px-4 py-3.5">
          <Skeleton className={`h-3.5 ${i === 0 ? "w-28" : i === cols - 1 ? "ml-auto w-14" : "w-36"}`} />
        </td>
      ))}
    </tr>
  );
}

/** Form skeleton — stacked label + boxed input placeholders */
export function FormSkeleton({ fields = 4 }: { fields?: number }) {
  return (
    <div className="space-y-5">
      {Array.from({ length: fields }).map((_, i) => (
        <div key={i}>
          <Skeleton className="mb-2 h-3 w-24" />
          <Skeleton className="h-10 w-full rounded-lg" />
        </div>
      ))}
    </div>
  );
}
