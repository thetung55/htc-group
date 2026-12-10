"use client";

import { ButtonHTMLAttributes, forwardRef } from "react";
import { Loader2 } from "lucide-react";

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: "primary" | "secondary" | "danger" | "ghost";
  size?: "sm" | "md" | "lg";
  loading?: boolean;
}

const variants: Record<string, string> = {
  primary:
    "bg-gold text-[#041019] border border-gold hover:bg-gold-hi hover:border-gold-hi font-semibold shadow-[0_0_20px_-6px_rgba(0,205,255,0.6)] hover:shadow-[0_0_24px_-4px_rgba(0,205,255,0.75)]",
  secondary:
    "bg-surface-hi/70 text-chalk border border-rim-hi hover:border-gold/60 hover:bg-surface-hi hover:text-gold font-medium",
  danger:
    "bg-danger-dim text-danger border border-danger/40 hover:bg-danger hover:text-[#0b0f17] hover:border-danger font-medium",
  ghost:
    "bg-transparent text-mist hover:text-chalk border border-transparent hover:border-rim hover:bg-surface-hi/60 font-medium",
};

const sizes: Record<string, string> = {
  sm: "h-9 px-3.5 text-xs",
  md: "h-10 px-4 text-sm",
  lg: "h-11 px-6 text-sm",
};

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  (
    {
      variant = "primary",
      size = "md",
      loading = false,
      disabled,
      children,
      className = "",
      ...props
    },
    ref,
  ) => {
    return (
      <button
        ref={ref}
        disabled={disabled || loading}
        className={`
          inline-flex items-center justify-center gap-2 rounded-lg
          transition-all duration-150 cursor-pointer
          active:scale-[0.985]
          focus:outline-none focus-visible:ring-2 focus-visible:ring-gold/70 focus-visible:ring-offset-2 focus-visible:ring-offset-void
          disabled:opacity-45 disabled:cursor-not-allowed disabled:active:scale-100
          ${variants[variant]}
          ${sizes[size]}
          ${className}
        `}
        {...props}
      >
        {loading && <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden />}
        {children}
      </button>
    );
  },
);

Button.displayName = "Button";
