"use client";

import { useEffect } from "react";
import { THEME_SYNC_EVENT, savedTheme, type Theme } from "./theme-provider";

/**
 * Pins the whole page to one theme while it's open, without touching the
 * reader's saved choice. Used by public profiles, whose owner picks Midnight
 * or Daylight for everyone who visits. Leaving the page restores the reader's
 * own theme.
 */
export function ThemeLock({ theme }: { theme: Theme }) {
  useEffect(() => {
    const root = document.documentElement;
    root.setAttribute("data-theme", theme);
    window.dispatchEvent(new Event(THEME_SYNC_EVENT));
    return () => {
      root.setAttribute("data-theme", savedTheme());
      window.dispatchEvent(new Event(THEME_SYNC_EVENT));
    };
  }, [theme]);

  // Runs while the server HTML is parsed, so a direct visit paints in the
  // locked theme straight away rather than flashing the reader's own first.
  return <script dangerouslySetInnerHTML={{ __html: `document.documentElement.setAttribute("data-theme",${JSON.stringify(theme)})` }} />;
}
