import Link from "next/link";
import { Clock, Headphones, Mail, MapPin, Phone } from "lucide-react";
import { Logo } from "./logo";
import { FacebookIcon, ZaloIcon } from "./icons";
import { company, footerPolicyLinks, mainNav } from "@/lib/site-config";
import type { PublicProjectTypeFilter } from "@/types/content";

function Column({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div>
      <h2 className="mb-4 text-lg font-bold text-site-text">{title}</h2>
      {children}
    </div>
  );
}

/** UI-023. */
export function Footer({
  projectTypes = [],
  lightLogoUrl,
  darkLogoUrl,
}: {
  projectTypes?: PublicProjectTypeFilter[];
  lightLogoUrl?: string | null;
  darkLogoUrl?: string | null;
}) {
  const contactRows = [
    { icon: MapPin, label: "Địa chỉ", value: company.address },
    { icon: Headphones, label: "CSKH", value: `${company.customerCare.phone} ${company.customerCare.contact}`, href: `tel:${company.customerCare.phone}` },
    { icon: Phone, label: "Hotline", value: `${company.hotline.phone} ${company.hotline.contact}`, href: `tel:${company.hotline.phone}` },
    { icon: Mail, label: "Email", value: company.email, href: `mailto:${company.email}` },
    { icon: Clock, label: "Thời gian làm việc", value: company.workingHours },
  ];

  return (
    <footer className="mt-16 border-t-[3px] border-site-accent bg-site-header text-sm">
      <div className="site-container grid gap-10 py-12 md:grid-cols-2 lg:grid-cols-4">
        <Column title={company.name}>
          <ul className="space-y-3 text-site-muted">
            {contactRows.map(({ icon: Icon, label, value, href }) => (
              <li key={label} className="flex gap-3">
                <Icon size={16} className="mt-0.5 shrink-0 text-site-accent" aria-hidden />
                <span>
                  <span className="block text-site-text">{label}</span>
                  {href ? <a href={href} className="hover:text-site-accent">{value}</a> : value}
                </span>
              </li>
            ))}
          </ul>
        </Column>
        <Column title="Chính sách và bảo mật">
          <ul className="space-y-2">
            {footerPolicyLinks.map((l) => (
              <li key={l.href}><Link href={l.href} className="text-site-muted hover:text-site-accent">{l.label}</Link></li>
            ))}
          </ul>
        </Column>
        <Column title="Loại dự án">
          <ul className="space-y-2">
            {projectTypes.length > 0 ? (
              projectTypes.map((t) => (
                <li key={t.id}>
                  <Link href={`/du-an/?type=${encodeURIComponent(t.slug)}`} className="text-site-muted hover:text-site-accent">
                    {t.name}
                  </Link>
                </li>
              ))
            ) : (
              <li>
                <Link href="/du-an/" className="text-site-muted hover:text-site-accent">
                  Tất cả dự án
                </Link>
              </li>
            )}
          </ul>
        </Column>
        <Column title="Liên hệ với chúng tôi">
          <iframe
            title="Bản đồ"
            src={company.mapEmbedUrl}
            loading="lazy"
            referrerPolicy="no-referrer-when-downgrade"
            className="h-44 w-full border-2 border-site-line"
          />
        </Column>
      </div>

      <div className="border-t border-site-line">
        <div className="site-container flex flex-col items-center gap-5 py-8 text-center">
          <Logo size="lg" lightLogoUrl={lightLogoUrl} darkLogoUrl={darkLogoUrl} />
          <div className="flex gap-3">
            <a href={company.facebookUrl} target="_blank" rel="noopener noreferrer" aria-label="Facebook" className="flex h-10 w-10 items-center justify-center rounded-full bg-site-accent text-site-ink hover:bg-site-accent2">
              <FacebookIcon />
            </a>
            <a href={company.zaloUrl} target="_blank" rel="noopener noreferrer" aria-label="Zalo" className="flex h-10 w-10 items-center justify-center rounded-full bg-site-accent text-site-ink hover:bg-site-accent2">
              <ZaloIcon size={26} />
            </a>
          </div>
          <nav aria-label="Menu chân trang">
            <ul className="flex flex-wrap justify-center gap-x-1 gap-y-2 text-site-muted">
              {mainNav.map((l, i) => (
                <li key={l.href} className="flex items-center gap-1">
                  {i > 0 && <span aria-hidden className="text-site-line">|</span>}
                  <Link href={l.href} className="px-1 hover:text-site-accent">{l.label}</Link>
                </li>
              ))}
            </ul>
          </nav>
          <p className="text-xs text-site-muted">{company.copyright}</p>
        </div>
      </div>
    </footer>
  );
}
