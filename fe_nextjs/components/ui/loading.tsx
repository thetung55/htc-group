"use client";

export function Loading() {
  return (
    <div className="flex items-center justify-center py-16">
      <div className="flex flex-col items-center gap-3">
        <div className="relative h-8 w-8">
          <div className="absolute inset-0 rounded-full border-2 border-rim" />
          <div className="absolute inset-0 animate-spin-slow rounded-full border-t-2 border-gold" />
        </div>
        <span className="text-xs font-medium tracking-wider text-dim animate-pulse-gold">
          Đang tải…
        </span>
      </div>
    </div>
  );
}

export function PageLoading() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-void">
      <div className="flex flex-col items-center gap-4">
        <div className="relative h-11 w-11">
          <div className="absolute inset-0 rounded-full border-2 border-rim" />
          <div className="absolute inset-0 animate-spin-slow rounded-full border-t-2 border-gold shadow-[0_0_16px_rgba(0,205,255,0.45)]" />
        </div>
        <span className="text-xs font-medium tracking-wider text-mist animate-pulse-gold">
          Đang tải hệ thống…
        </span>
      </div>
    </div>
  );
}
