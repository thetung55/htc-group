"use client";

import { useEffect, useSyncExternalStore } from "react";
import { useRouter } from "next/navigation";
import { useAuthStore } from "@/stores/auth-store";
import { Sidebar } from "@/components/layout/sidebar";
import { PageLoading } from "@/components/ui/loading";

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
  const hydrated = useAuthHydrated();

  useEffect(() => {
    if (hydrated && !isAuthenticated) {
      document.cookie = "auth-token=; path=/; expires=Thu, 01 Jan 1970 00:00:00 GMT";
      router.replace(`/login/?returnUrl=${encodeURIComponent(window.location.pathname)}`);
    }
  }, [hydrated, isAuthenticated, router]);

  if (!hydrated || !isAuthenticated) {
    return (
      <div className="admin-theme min-h-screen">
        <PageLoading />
      </div>
    );
  }

  return (
    <div className="admin-theme flex min-h-screen bg-void">
      <Sidebar />
      <main className="min-w-0 flex-1 overflow-auto px-10 py-8 animate-fade-in">{children}</main>
    </div>
  );
}
