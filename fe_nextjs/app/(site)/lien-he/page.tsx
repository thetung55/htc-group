import type { Metadata } from "next";
import { Clock, Factory, Headphones, Mail, Phone, Store } from "lucide-react";
import { company, contactIntro } from "@/lib/site-config";
import { Breadcrumb, PageHero } from "@/components/site/ui";
import { ContactForm } from "@/components/site/contact-form";

export const metadata: Metadata = {
  title: "Liên hệ",
  description: contactIntro,
  alternates: { canonical: "/lien-he/" },
};

/** PAGE-003 — contact info (UI-018), form (UI-017), map (UI-026). */
export default function ContactPage() {
  const rows = [
    { icon: Factory, title: "Địa chỉ nhà máy", value: company.address },
    { icon: Store, title: "Văn phòng bán hàng", value: company.salesOffice },
    { icon: Phone, title: "Hotline", value: `${company.hotline.phone} – ${company.hotline.contact}`, href: `tel:${company.hotline.phone}` },
    { icon: Headphones, title: "Chăm sóc khách hàng", value: `${company.customerCare.phone} – ${company.customerCare.contact}`, href: `tel:${company.customerCare.phone}` },
    { icon: Mail, title: "Email", value: company.email, href: `mailto:${company.email}` },
    { icon: Clock, title: "Thời gian làm việc", value: company.workingHours },
  ];

  return (
    <>
      <PageHero title="Liên hệ" />
      <Breadcrumb items={[{ label: "Liên hệ" }]} />
      <div className="site-container grid gap-12 py-12 lg:grid-cols-2">
        <section aria-labelledby="contact-info">
          <h2 id="contact-info" className="sr-only">Thông tin liên hệ</h2>
          <ul className="space-y-6">
            {rows.map(({ icon: Icon, title, value, href }) => (
              <li key={title} className="flex gap-4">
                <Icon size={22} className="mt-1 shrink-0 text-site-accent" aria-hidden />
                <div>
                  <h3 className="inline-block border-b border-site-accent pb-1 text-lg font-medium text-site-accent">{title}</h3>
                  <p className="mt-2 text-sm text-site-text">
                    {href ? <a href={href} className="hover:text-site-accent">{value}</a> : value}
                  </p>
                </div>
              </li>
            ))}
          </ul>
        </section>
        <section aria-labelledby="contact-form">
          <h2 id="contact-form" className="text-[26px] font-bold uppercase text-site-accent">Liên hệ</h2>
          <p className="mb-6 mt-3 text-sm leading-relaxed text-site-muted">{contactIntro}</p>
          <ContactForm />
        </section>
      </div>
      <iframe
        title="Bản đồ vị trí công ty"
        src={company.mapEmbedUrl}
        loading="lazy"
        referrerPolicy="no-referrer-when-downgrade"
        className="block h-[300px] w-full border-0"
      />
    </>
  );
}
