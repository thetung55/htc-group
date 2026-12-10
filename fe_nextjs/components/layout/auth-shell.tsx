/**
 * Two-column frame of the sign-in pages (login, forgot / reset password):
 * Raven Black obsidian cyan architectural panel on desktop, unified rounded form card on the right.
 */
export function AuthShell({ eyebrow, title, description, children }: {
  eyebrow: string;
  title: string;
  description?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <div className="flex min-h-screen bg-void">
      {/* Left decorative panel */}
      <div className="relative hidden w-1/2 flex-col justify-between overflow-hidden border-r border-rim bg-surface/50 p-12 lg:flex">
        {/* Background grid lines */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 opacity-[0.06]"
          style={{
            backgroundImage:
              "linear-gradient(var(--gold) 1px, transparent 1px), linear-gradient(90deg, var(--gold) 1px, transparent 1px)",
            backgroundSize: "52px 52px",
          }}
        />

        {/* Ambient cyan spotlight glow */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -left-24 -top-24 h-[420px] w-[420px] rounded-full opacity-20 blur-3xl"
          style={{ background: "radial-gradient(circle, var(--gold) 0%, transparent 70%)" }}
        />

        {/* Top label */}
        <div className="relative z-10 flex items-center gap-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg border border-gold/40 bg-gold-ghost shadow-[0_0_18px_-4px_rgba(0,205,255,0.5)]">
            <span className="font-mono text-xs font-bold tracking-wider text-gold">RB</span>
          </div>
          <div>
            <span className="block text-sm font-bold tracking-tight text-chalk">Raven Black</span>
            <span className="block text-[10px] uppercase tracking-[0.18em] text-gold">Bar · Beer Garden · Lighting</span>
          </div>
        </div>

        {/* Center editorial typography */}
        <div className="relative z-10 select-none">
          <p className="pointer-events-none absolute -left-2 -top-14 font-mono text-[110px] font-bold leading-none text-gold opacity-[0.05]">
            RB
          </p>
          <h2 className="text-4xl font-bold leading-tight tracking-tight text-chalk xl:text-5xl">
            Hệ thống
            <br />
            <span className="text-gold">quản trị nội dung</span>
          </h2>
          <p className="mt-4 max-w-sm text-sm leading-relaxed text-mist">
            Quản lý dự án Bar &amp; Beer Garden, giao diện thương hiệu, thư viện media, bài viết và phân quyền thành viên.
          </p>
        </div>

        {/* Bottom system info */}
        <div className="relative z-10 flex items-center gap-2 font-mono text-[11px] text-dim">
          <span className="h-1.5 w-1.5 rounded-full bg-ok" aria-hidden />
          <p>RAVEN BLACK · CMS CONSOLE</p>
        </div>
      </div>

      {/* Right form panel */}
      <div className="flex flex-1 items-center justify-center p-6 sm:p-10 lg:p-16">
        <div className="w-full max-w-md animate-fade-in">
          {/* Mobile logo */}
          <div className="mb-8 flex items-center gap-2.5 lg:hidden">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg border border-gold/40 bg-gold-ghost">
              <span className="font-mono text-xs font-bold text-gold">RB</span>
            </div>
            <span className="text-base font-bold tracking-tight text-chalk">Raven Black</span>
          </div>

          <div className="rounded-2xl border border-rim bg-surface/90 p-7 shadow-[0_20px_50px_-20px_rgba(0,0,0,0.65)] backdrop-blur-sm sm:p-8">
            {/* Heading */}
            <div className="mb-7">
              <p className="mb-2 inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.16em] text-gold">
                <span className="h-1.5 w-1.5 rounded-full bg-gold" aria-hidden />
                {eyebrow}
              </p>
              <h1 className="text-2xl font-bold leading-tight tracking-tight text-chalk sm:text-3xl">
                {title}
              </h1>
              {description && <p className="mt-2 text-sm leading-relaxed text-mist">{description}</p>}
            </div>

            {children}
          </div>

          {/* Footer */}
          <p className="mt-6 text-center font-mono text-[11px] uppercase tracking-widest text-dim">
            Công Ty Cổ Phần Raven Black · Khu vực quản trị
          </p>
        </div>
      </div>
    </div>
  );
}
