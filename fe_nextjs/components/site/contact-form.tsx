"use client";

import { useMemo, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Loader2 } from "lucide-react";
import { postPublic } from "@/lib/site-client";
import { getDictionary, type Locale } from "@/lib/i18n";

const FIELDS = ["fullName", "email", "phone", "company", "message"] as const;

const input =
  "site-input-glow w-full rounded-xl border border-site-line bg-site-bg/80 p-3.5 text-sm text-site-text placeholder:text-site-muted/70 focus:outline-none";

function Field({ id, label, required, error, children }: {
  id: string;
  label: string;
  required?: boolean;
  error?: string;
  children: React.ReactNode;
}) {
  return (
    <div>
      <label htmlFor={id} className="mb-1.5 block text-sm text-site-text">
        {label}
        {required && <span className="text-site-accent"> *</span>}
      </label>
      {children}
      {error && <p id={`${id}-error`} className="mt-1 text-xs text-red-400">{error}</p>}
    </div>
  );
}

/** UI-017 — stored in the database only (Q-002); 5 submissions / 10 minutes / IP on the API. */
export function ContactForm({ locale = "vi", submitLabel }: { locale?: Locale; submitLabel?: string }) {
  const f = getDictionary(locale).contact.form;
  const schema = useMemo(
    () =>
      z.object({
        fullName: z.string().trim().min(1, f.reqName).max(150, f.maxChars(150)),
        email: z.string().trim().min(1, f.reqEmail).email(f.badEmail).max(150, f.maxChars(150)),
        phone: z.string().trim().max(30, f.maxChars(30)).regex(/^[0-9+().\s-]*$/, f.badPhone).optional(),
        company: z.string().trim().max(200, f.maxChars(200)).optional(),
        message: z.string().trim().min(1, f.reqMessage).max(4000, f.maxChars(4000)),
      }),
    [f],
  );
  type FormValues = z.infer<typeof schema>;

  const [status, setStatus] = useState<{ kind: "ok" | "error"; text: string } | null>(null);
  const { register, handleSubmit, reset, setError, formState: { errors, isSubmitting } } = useForm<FormValues>({
    resolver: zodResolver(schema),
  });

  const onSubmit = async (v: FormValues) => {
    setStatus(null);
    const r = await postPublic("/contact-messages", {
      fullName: v.fullName,
      email: v.email,
      phone: v.phone || null,
      company: v.company || null,
      message: v.message,
      sourcePage: window.location.pathname,
    });
    if (r.success) {
      reset();
      setStatus({ kind: "ok", text: f.ok });
    } else {
      for (const e of r.errors) {
        if (e.field && (FIELDS as readonly string[]).includes(e.field)) {
          setError(e.field as keyof FormValues, { type: "server", message: e.message });
        }
      }
      setStatus({ kind: "error", text: r.message || f.errorFallback });
    }
  };

  const aria = (name: keyof FormValues) =>
    errors[name] ? { "aria-invalid": true, "aria-describedby": `${name}-error` } : {};

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <Field id="fullName" label={f.fullName} required error={errors.fullName?.message}>
          <input id="fullName" placeholder={f.fullNamePlaceholder} autoComplete="name" className={input} {...aria("fullName")} {...register("fullName")} />
        </Field>
        <Field id="email" label={f.email} required error={errors.email?.message}>
          <input id="email" type="email" placeholder={f.emailPlaceholder} autoComplete="email" className={input} {...aria("email")} {...register("email")} />
        </Field>
      </div>
      <Field id="phone" label={f.phone} error={errors.phone?.message}>
        <input id="phone" type="tel" placeholder={f.phonePlaceholder} autoComplete="tel" className={input} {...aria("phone")} {...register("phone")} />
      </Field>
      <Field id="company" label={f.company} error={errors.company?.message}>
        <input id="company" placeholder={f.companyPlaceholder} autoComplete="organization" className={input} {...aria("company")} {...register("company")} />
      </Field>
      <Field id="message" label={f.message} required error={errors.message?.message}>
        <textarea id="message" rows={5} placeholder={f.messagePlaceholder} className={input} {...aria("message")} {...register("message")} />
      </Field>

      {status && (
        <p role={status.kind === "ok" ? "status" : "alert"} className={`border px-4 py-3 text-sm ${status.kind === "ok" ? "border-green-500/40 bg-green-500/15 text-site-text" : "border-red-500/40 bg-red-500/15 text-site-text"}`}>
          {status.text}
        </p>
      )}

      <button
        type="submit"
        disabled={isSubmitting}
        className="site-btn site-cta-orbit site-sheen site-accent-glow flex h-[52px] w-full items-center justify-center gap-2 rounded-xl bg-site-accent text-base font-semibold text-site-ink hover:bg-site-accent2 disabled:opacity-60"
      >
        {isSubmitting && <Loader2 size={18} className="animate-spin" aria-hidden />}
        {submitLabel ?? f.submit}
      </button>
    </form>
  );
}
