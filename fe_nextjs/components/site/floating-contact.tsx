import { Mail, Phone } from "lucide-react";
import { FacebookIcon, ZaloIcon } from "./icons";
import { company } from "@/lib/site-config";

const buttons = [
  { label: "Facebook", href: company.facebookUrl, color: "#00029E", icon: <FacebookIcon size={22} />, external: true },
  { label: "Zalo", href: company.zaloUrl, color: "#2B8CFF", icon: <ZaloIcon size={30} />, external: true },
  { label: `Gọi ${company.hotline.phone}`, href: `tel:${company.hotline.phone}`, color: "#DB2525", icon: <Phone size={20} />, external: false },
  { label: "Gửi email", href: `mailto:${company.email}`, color: "#DD8C00", icon: <Mail size={20} />, external: false },
];

/** UI-019 — floating contact buttons, bottom right. Smaller on mobile so they cover less content. */
export function FloatingContact() {
  return (
    <div className="fixed bottom-4 right-3 z-30 flex flex-col gap-3 md:bottom-[30px] md:right-[30px]">
      {buttons.map((b) => (
        <a
          key={b.label}
          href={b.href}
          aria-label={b.label}
          title={b.label}
          {...(b.external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
          className="flex h-11 w-11 items-center justify-center rounded-full text-white transition-transform hover:scale-110 md:h-14 md:w-14"
          style={{ backgroundColor: b.color, boxShadow: `0 0 0 6px ${b.color}33, 0 0 16px ${b.color}88` }}
        >
          {b.icon}
        </a>
      ))}
    </div>
  );
}
