"use client";

import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Loader2 } from "lucide-react";
import { postPublic } from "@/lib/site-client";

// Field rules follow the API (SubmitContactMessageRequest). "Tin nhắn" is marked required as on the original form (Q-023).
const schema = z.object({
  fullName: z.string().trim().min(1, "Vui lòng nhập họ và tên.").max(150, "Tối đa 150 ký tự."),
  email: z.string().trim().min(1, "Vui lòng nhập email.").email("Email không hợp lệ.").max(150, "Tối đa 150 ký tự."),
  phone: z.string().trim().max(30, "Tối đa 30 ký tự.").regex(/^[0-9+().\s-]*$/, "Số điện thoại không hợp lệ.").optional(),
  company: z.string().trim().max(200, "Tối đa 200 ký tự.").optional(),
  message: z.string().trim().min(1, "Vui lòng nhập nội dung tin nhắn.").max(4000, "Tối đa 4000 ký tự."),
});
type FormValues = z.infer<typeof schema>;
const FIELDS = ["fullName", "email", "phone", "company", "message"] as const;

const input =
  "w-full border border-site-line bg-site-surface p-[15px] text-sm text-site-text placeholder:text-site-muted/70 focus:border-site-accent focus:outline-none";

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
export function ContactForm() {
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
      setStatus({ kind: "ok", text: "Cảm ơn Quý khách! Tin nhắn đã được gửi, chúng tôi sẽ liên hệ lại sớm." });
    } else {
      // Field errors from the API go under their inputs; the message (Vietnamese, e.g. 1090 rate limit) above the button.
      for (const e of r.errors) {
        if (e.field && (FIELDS as readonly string[]).includes(e.field)) {
          setError(e.field as keyof FormValues, { type: "server", message: e.message });
        }
      }
      setStatus({ kind: "error", text: r.message || "Gửi không thành công. Vui lòng thử lại." });
    }
  };

  const aria = (name: keyof FormValues) =>
    errors[name] ? { "aria-invalid": true, "aria-describedby": `${name}-error` } : {};

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <Field id="fullName" label="Họ và tên" required error={errors.fullName?.message}>
          <input id="fullName" placeholder="Họ và tên" autoComplete="name" className={input} {...aria("fullName")} {...register("fullName")} />
        </Field>
        <Field id="email" label="Email" required error={errors.email?.message}>
          <input id="email" type="email" placeholder="Email" autoComplete="email" className={input} {...aria("email")} {...register("email")} />
        </Field>
      </div>
      <Field id="phone" label="Số điện thoại" error={errors.phone?.message}>
        <input id="phone" type="tel" placeholder="Số điện thoại" autoComplete="tel" className={input} {...aria("phone")} {...register("phone")} />
      </Field>
      <Field id="company" label="Công ty" error={errors.company?.message}>
        <input id="company" placeholder="Tên công ty" autoComplete="organization" className={input} {...aria("company")} {...register("company")} />
      </Field>
      <Field id="message" label="Tin nhắn" required error={errors.message?.message}>
        <textarea id="message" rows={5} placeholder="Nhập nội dung tin nhắn của bạn..." className={input} {...aria("message")} {...register("message")} />
      </Field>

      {status && (
        <p role={status.kind === "ok" ? "status" : "alert"} className={`border px-4 py-3 text-sm ${status.kind === "ok" ? "border-green-500/40 bg-green-500/15 text-site-text" : "border-red-500/40 bg-red-500/15 text-site-text"}`}>
          {status.text}
        </p>
      )}

      <button
        type="submit"
        disabled={isSubmitting}
        className="flex h-[55px] w-full items-center justify-center gap-2 bg-site-accent text-lg font-medium text-site-ink hover:bg-site-accent2 disabled:opacity-60"
      >
        {isSubmitting && <Loader2 size={18} className="animate-spin" aria-hidden />}
        Gửi tin nhắn
      </button>
    </form>
  );
}
