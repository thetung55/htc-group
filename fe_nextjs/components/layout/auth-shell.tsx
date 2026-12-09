/**
 * Two-column frame of the sign-in pages (login, forgot / reset password):
 * decorative panel on the left (desktop), the form column on the right.
 */
export function AuthShell({ eyebrow, title, description, children }: {
  eyebrow: string;
  title: string;
  description?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <div className="min-h-screen bg-void flex">
      {/* Left decorative panel */}
      <div className="hidden lg:flex w-1/2 relative flex-col justify-between p-12 border-r border-rim overflow-hidden">
        {/* Background grid lines */}
        <div
          className="absolute inset-0 opacity-[0.03]"
          style={{
            backgroundImage:
              "linear-gradient(var(--chalk) 1px, transparent 1px), linear-gradient(90deg, var(--chalk) 1px, transparent 1px)",
            backgroundSize: "48px 48px",
          }}
        />

        {/* Corner accent */}
        <div className="absolute top-0 left-0 w-24 h-24">
          <div className="absolute top-0 left-0 w-full h-px bg-gold opacity-40" />
          <div className="absolute top-0 left-0 h-full w-px bg-gold opacity-40" />
        </div>
        <div className="absolute bottom-0 right-0 w-24 h-24">
          <div className="absolute bottom-0 right-0 w-full h-px bg-gold opacity-40" />
          <div className="absolute bottom-0 right-0 h-full w-px bg-gold opacity-40" />
        </div>

        {/* Top label */}
        <div className="relative z-10">
          <span className="text-[10px] uppercase tracking-[0.25em] text-gold">
            HTC Group
          </span>
        </div>

        {/* Big decorative text */}
        <div className="relative z-10 select-none">
          <p
            className="text-[120px] leading-none font-light text-chalk opacity-[0.04] absolute -top-10 -left-4 pointer-events-none"
            style={{ fontFamily: "var(--font-cormorant)" }}
          >
            HTC
          </p>
          <h2
            className="text-5xl leading-tight text-chalk"
            style={{ fontFamily: "var(--font-cormorant)", fontWeight: 300 }}
          >
            Trang
            <br />
            <span className="text-gold italic">quản trị</span>
          </h2>
          <p className="mt-4 text-sm text-dim max-w-xs leading-relaxed">
            Quản lý sản phẩm, bài viết, media và tài khoản của website.
          </p>
        </div>

        {/* Bottom system info */}
        <div
          className="relative z-10 text-[10px] text-ash space-y-1"
          style={{ fontFamily: "var(--font-jetbrains)" }}
        >
          <p>HTC GROUP · CMS</p>
        </div>
      </div>

      {/* Right form panel */}
      <div className="flex-1 flex items-center justify-center p-8 lg:p-16">
        <div className="w-full max-w-sm animate-fade-in">
          {/* Mobile logo */}
          <div className="lg:hidden mb-10 flex items-center gap-2.5">
            <div className="w-7 h-7 bg-gold-ghost border border-gold-dim flex items-center justify-center">
              <span
                className="text-gold text-xs font-bold"
                style={{ fontFamily: "var(--font-jetbrains)" }}
              >
                HTC
              </span>
            </div>
            <span
              className="text-chalk text-lg"
              style={{ fontFamily: "var(--font-cormorant)", fontWeight: 600 }}
            >
              HTC Group
            </span>
          </div>

          {/* Heading */}
          <div className="mb-10">
            <p className="text-[10px] uppercase tracking-[0.2em] text-gold mb-3">
              {eyebrow}
            </p>
            <h1
              className="text-4xl text-chalk leading-none"
              style={{ fontFamily: "var(--font-cormorant)", fontWeight: 600 }}
            >
              {title}
            </h1>
            {description && <p className="text-sm text-dim mt-2">{description}</p>}
          </div>

          {children}

          {/* Footer */}
          <p
            className="mt-10 text-[10px] text-ash text-center tracking-widest uppercase"
            style={{ fontFamily: "var(--font-jetbrains)" }}
          >
            HTC Group · Khu vực quản trị
          </p>
        </div>
      </div>
    </div>
  );
}
