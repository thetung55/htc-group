import type { CSSProperties } from "react";
import { Mail, Phone } from "lucide-react";
import { FacebookIcon, ZaloIcon } from "./icons";
import { BackToTopRing } from "./effects";
import { company } from "@/lib/site-config";
import type { Locale } from "@/lib/i18n";

/** UI-019 — floating contact buttons, bottom right. Smaller on mobile so they cover less content. */
export function FloatingContact({ locale = "vi" }: { locale?: Locale }) {
  const buttons = [
    { label: "Facebook", href: company.facebookUrl, color: "#00029E", icon: <FacebookIcon size={22} />, external: true, ring: false },
    { label: "Zalo", href: company.zaloUrl, color: "#2B8CFF", icon: <ZaloIcon size={30} />, external: true, ring: false },
    {
      label: locale === "en" ? `Call ${company.hotline.phone}` : `Gọi ${company.hotline.phone}`,
      href: `tel:${company.hotline.phone}`,
      color: "#DB2525",
      icon: <Phone size={20} />,
      external: false,
      ring: true,
    },
    {
      label: locale === "en" ? "Send email" : "Gửi email",
      href: `mailto:${company.email}`,
      color: "#DD8C00",
      icon: <Mail size={20} />,
      external: false,
      ring: false,
    },
  ];

  return (
    <div className="fixed bottom-3 right-2.5 z-30 flex flex-col items-center gap-2.5 sm:bottom-5 sm:right-4 sm:gap-3 md:bottom-[30px] md:right-[30px] md:gap-4">
      <BackToTopRing locale={locale} />
      {buttons.map((b, i) => (
        <a
          key={b.label}
          href={b.href}
          aria-label={b.label}
          title={b.label}
          {...(b.external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
          className="floating-contact-btn flex h-9 w-9 items-center justify-center rounded-full text-white transition-transform sm:h-11 sm:w-11 md:h-14 md:w-14"
          style={
            {
              backgroundColor: b.color,
              "--contact-color": b.color,
              "--contact-delay": `${i * 0.3}s`,
            } as CSSProperties
          }
        >
          <span className={`${b.ring ? "floating-contact-ring" : "floating-contact-pop"} scale-[0.78] sm:scale-90 md:scale-100`}>
            {b.icon}
          </span>
        </a>
      ))}
    </div>
  );
}
