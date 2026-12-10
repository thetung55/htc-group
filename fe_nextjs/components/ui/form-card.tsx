"use client";

import { useId } from "react";
import { motion } from "motion/react";
import { staggerContainer, fieldReveal } from "@/components/motion/variants";

interface FormCardProps {
  children: React.ReactNode;
  className?: string;
}

/** Animated form wrapper — stagger reveals each direct child */
export function FormCard({ children, className = "" }: FormCardProps) {
  return (
    <motion.div
      className={`max-w-lg rounded-xl border border-rim bg-surface p-6 shadow-[0_12px_36px_-18px_rgba(0,0,0,0.55)] sm:p-7 ${className}`}
      variants={staggerContainer}
      initial="hidden"
      animate="visible"
    >
      {children}
    </motion.div>
  );
}

/** Single animated form field wrapper */
export function FormField({ children }: { children: React.ReactNode }) {
  return <motion.div variants={fieldReveal}>{children}</motion.div>;
}

/** Animated select — unified boxed style matching Input & boxInput */
export function SelectField({
  label,
  error,
  children,
  id,
  className = "",
  ...props
}: React.SelectHTMLAttributes<HTMLSelectElement> & { label?: string; error?: string }) {
  const autoId = useId();
  const fieldId = id ?? autoId;
  return (
    <div className="w-full">
      {label && (
        <label htmlFor={fieldId} className="mb-1.5 block text-xs font-medium tracking-wide text-mist">
          {label}
        </label>
      )}
      <select
        id={fieldId}
        className={`w-full rounded-lg border bg-void/90 px-3.5 py-2.5 text-sm text-chalk outline-none transition-colors duration-150 focus:ring-2 [&>option]:bg-surface ${
          error
            ? "border-danger focus:border-danger focus:ring-danger/20"
            : "border-rim hover:border-rim-hi focus:border-gold focus:ring-gold/20"
        } ${className}`}
        {...props}
      >
        {children}
      </select>
      {error && <p className="mt-1.5 text-xs text-danger">{error}</p>}
    </div>
  );
}

/** Animated textarea — unified boxed style matching Input & boxInput */
export function TextareaField({
  label,
  error,
  id,
  className = "",
  ...props
}: React.TextareaHTMLAttributes<HTMLTextAreaElement> & { label?: string; error?: string }) {
  const autoId = useId();
  const fieldId = id ?? autoId;
  return (
    <div className="w-full">
      {label && (
        <label htmlFor={fieldId} className="mb-1.5 block text-xs font-medium tracking-wide text-mist">
          {label}
        </label>
      )}
      <textarea
        id={fieldId}
        className={`w-full resize-y rounded-lg border bg-void/90 px-3.5 py-2.5 text-sm text-chalk outline-none transition-colors duration-150 placeholder:text-ash focus:ring-2 ${
          error
            ? "border-danger focus:border-danger focus:ring-danger/20"
            : "border-rim hover:border-rim-hi focus:border-gold focus:ring-gold/20"
        } ${className}`}
        {...props}
      />
      {error && <p className="mt-1.5 text-xs text-danger">{error}</p>}
    </div>
  );
}
