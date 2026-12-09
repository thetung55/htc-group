import Link from "next/link";

export default function BackofficeNotFound() {
  return (
    <div className="admin-theme flex min-h-screen flex-col items-center justify-center p-8 text-center">
      <p className="text-5xl font-semibold text-gold">404</p>
      <p className="mt-3 text-sm text-mist">Không tìm thấy trang quản trị yêu cầu.</p>
      <Link href="/admin/" className="mt-6 border border-gold-dim px-4 py-2 text-xs uppercase tracking-widest text-gold hover:bg-gold-ghost">
        Về bảng điều khiển
      </Link>
    </div>
  );
}
