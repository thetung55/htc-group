"use client";

import { InputHTMLAttributes, forwardRef, useId } from "react";

interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string;
}

export const Input = forwardRef<HTMLInputElement, InputProps>(
  ({ label, error, className = "", id, ...props }, ref) => {
    const autoId = useId();
    const inputId = id ?? autoId;
    return (
      <div className="w-full">
        {label && (
          <label
            htmlFor={inputId}
            className="mb-1.5 block text-xs font-medium tracking-wide text-mist"
          >
            {label}
          </label>
        )}
        <input
          ref={ref}
          id={inputId}
          aria-invalid={error ? true : undefined}
          className={`
            w-full rounded-lg border bg-void/90
            px-3.5 py-2.5
            text-sm text-chalk
            transition-colors duration-150
            outline-none
            placeholder:text-ash
            focus:ring-2
            disabled:cursor-not-allowed disabled:opacity-50
            ${
              error
                ? "border-danger focus:border-danger focus:ring-danger/20"
                : "border-rim hover:border-rim-hi focus:border-gold focus:ring-gold/20"
            }
            ${className}
          `}
          {...props}
        />
        {error && <p className="mt-1.5 text-xs text-danger">{error}</p>}
      </div>
    );
  },
);

Input.displayName = "Input";
