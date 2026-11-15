"use client";

import { Moon, Sun } from "lucide-react";
import { useTheme } from "./theme-provider";

/**
 * Dark/light switch for the top bar. The knob position and icon come from CSS
 * keyed on <html data-theme> (see .theme-toggle in globals.css), which the
 * pre-paint script has already set, so the switch is right on first paint
 * instead of sliding over once React has caught up.
 */
export function ThemeToggle({ className = "" }: { className?: string }) {
  const { theme, toggle } = useTheme();
  const next = theme === "dark" ? "light" : "dark";

  return (
    <button
      type="button"
      onClick={toggle}
      role="switch"
      aria-checked={theme === "light"}
      aria-label={`Switch to ${next} mode`}
      title={`Switch to ${next} mode`}
      className={`theme-toggle relative flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-[var(--color-c-border)] bg-[var(--color-c-surface-1)] transition-colors hover:border-[var(--color-c-border-strong)] sm:w-14 sm:justify-start sm:px-1 ${className}`}
    >
      {/* Faint icons on the track show both choices (wider screens; phones get a round button). */}
      <Moon aria-hidden className="pointer-events-none absolute left-2 hidden h-3 w-3 text-[var(--color-c-dim)] sm:block" />
      <Sun aria-hidden className="pointer-events-none absolute right-2 hidden h-3 w-3 text-[var(--color-c-dim)] sm:block" />
      <span className="theme-toggle-knob relative flex h-6 w-6 items-center justify-center rounded-full bg-[var(--color-c-lime)] text-[var(--color-c-on-accent)] shadow-sm">
        <Moon className="theme-toggle-dark h-3.5 w-3.5" />
        <Sun className="theme-toggle-light h-3.5 w-3.5" />
      </span>
    </button>
  );
}
