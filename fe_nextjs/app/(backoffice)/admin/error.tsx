"use client";

import { useEffect } from "react";
import { Button } from "@/components/ui/button";

interface ErrorProps {
  error: Error & { digest?: string };
  reset: () => void;
}

export default function DashboardError({ error, reset }: ErrorProps) {
  useEffect(() => {
    console.error("[Dashboard Error]", error);
  }, [error]);

  return (
    <div className="flex items-center justify-center py-28 animate-fade-in">
      <div className="max-w-md rounded-2xl border border-rim bg-surface p-8 text-center shadow-xl">
        <p className="mb-3 text-xs font-semibold uppercase tracking-[0.18em] text-danger">
          Lỗi hệ thống
        </p>
        <h2 className="mb-3 text-2xl font-bold tracking-tight text-chalk">
          Đã xảy ra lỗi
        </h2>
        <p className="mb-3 text-sm leading-relaxed text-mist">
          {error.message || "Có lỗi không mong muốn khi tải trang này."}
        </p>
        {error.digest && (
          <p className="mb-6 font-mono text-xs text-dim">
            Mã lỗi: {error.digest}
          </p>
        )}
        <Button variant="secondary" size="sm" onClick={reset}>
          Thử lại
        </Button>
      </div>
    </div>
  );
}
