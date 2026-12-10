"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { usePathname, useRouter } from "next/navigation";
import { Menu } from "lucide-react";
import { useAuthStore } from "@/stores/auth-store";
import { Sidebar } from "@/components/layout/sidebar";
import { PageLoading } from "@/components/ui/loading";
import { clearAuthCookie } from "@/lib/auth-cookie";

/** True once the persisted auth state (localStorage) has been restored; false on the server. */
function useAuthHydrated() {
  return useSyncExternalStore(
    (cb) => useAuthStore.persist.onFinishHydration(cb),
    () => useAuthStore.persist.hasHydrated(),
    () => false,
  );
}

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const router = useRouter();
  const pathname = usePathname();
  const hydrated = useAuthHydrated();
  const [mobileOpen, setMobileOpen] = useState(false);

  const [lastPath, setLastPath] = useState(pathname);
  if (pathname !== lastPath) {
    setLastPath(pathname);
    setMobileOpen(false);
  }

  useEffect(() => {
    if (hydrated && !isAuthenticated) {
      clearAuthCookie();
      router.replace(`/login/?returnUrl=${encodeURIComponent(window.location.pathname)}`);
    }
  }, [hydrated, isAuthenticated, router]);

  useEffect(() => {
    if (!mobileOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setMobileOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [mobileOpen]);

  if (!hydrated || !isAuthenticated) {
    return (
      <div className="admin-theme min-h-screen">
        <PageLoading />
      </div>
    );
  }

  return (
    <div className="admin-theme flex min-h-screen flex-col bg-void lg:flex-row">
      {/* Mobile top bar */}
      <div className="sticky top-0 z-30 flex items-center justify-between border-b border-rim bg-surface/95 px-4 py-3 backdrop-blur-md lg:hidden">
        <div className="flex items-center gap-2.5">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg border border-gold/40 bg-gold-ghost">
            <span className="font-mono text-xs font-bold text-gold">RB</span>
          </div>
          <span className="text-sm font-bold text-chalk">Raven Black</span>
        </div>
        <button
          type="button"
          onClick={() => setMobileOpen(true)}
          aria-label="Mở menu quản trị"
          aria-expanded={mobileOpen}
          className="flex h-9 w-9 items-center justify-center rounded-lg border border-rim bg-void text-mist hover:border-gold/60 hover:text-chalk"
        >
          <Menu className="h-4 w-4" />
        </button>
      </div>

      <Sidebar mobileOpen={mobileOpen} onClose={() => setMobileOpen(false)} />

      <main className="min-w-0 flex-1 overflow-auto px-4 py-6 sm:px-8 sm:py-8 lg:px-10 animate-fade-in">
        <div className="mx-auto max-w-[1440px]">{children}</div>
      </main>
    </div>
  );
}
