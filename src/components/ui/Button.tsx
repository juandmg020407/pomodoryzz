"use client";

import type { ButtonHTMLAttributes, ReactNode } from "react";

type Variant = "primary" | "ghost" | "quiet";

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant;
  children: ReactNode;
}

/**
 * Botón con forma de cartela de caligrafía.
 *
 * El primario no es una píldora de color sólido: es un rectángulo de tinta con
 * el borde marcado y las letras muy espaciadas, como el rótulo de un pergamino.
 * El relleno de acento aparece al pasar por encima, igual que la tinta cala en
 * el papel.
 */
export function Button({
  variant = "ghost",
  children,
  className = "",
  ...rest
}: ButtonProps) {
  const base =
    "relative inline-flex items-center justify-center gap-2 transition-all duration-300 " +
    "disabled:pointer-events-none disabled:opacity-40 select-none";

  const variants: Record<Variant, string> = {
    primary:
      "px-10 py-3.5 text-sm uppercase tracking-[0.34em] font-medium " +
      "text-[var(--text-strong)] border border-[color-mix(in_oklab,var(--accent)_55%,transparent)] " +
      "bg-[color-mix(in_oklab,var(--accent)_12%,transparent)] rounded-[3px] " +
      "hover:bg-[color-mix(in_oklab,var(--accent)_26%,transparent)] " +
      "hover:border-[var(--accent-bright)] hover:tracking-[0.4em] " +
      "shadow-[0_10px_38px_rgb(7_6_5_/_0.5)] active:scale-[0.985]",
    ghost:
      "px-4 py-2 text-xs uppercase tracking-[0.2em] text-[var(--text-muted)] " +
      "border border-[var(--paper-edge)] rounded-[2px] " +
      "hover:text-[var(--text-strong)] hover:border-[var(--paper-light)] " +
      "hover:bg-[var(--paper-1)] active:scale-[0.98]",
    quiet:
      "p-2 rounded-[2px] text-[var(--text-faint)] " +
      "hover:text-[var(--text-strong)] hover:bg-[var(--paper-2)] active:scale-95",
  };

  return (
    <button className={`${base} ${variants[variant]} ${className}`} {...rest}>
      {children}
    </button>
  );
}
