"use client";

import { useCallback, useSyncExternalStore } from "react";
import { THEME_STORAGE_KEY, writeStorage, type Theme } from "@/lib/preferences";

const listeners = new Set<() => void>();
function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}
// The boot script in <head> has already put the theme on <html data-theme>.
function getSnapshot(): Theme {
  return document.documentElement.dataset.theme === "dark" ? "dark" : "light";
}
function getServerSnapshot(): Theme {
  return "light";
}

export function useTheme(): { theme: Theme; toggle: () => void } {
  const theme = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
  const toggle = useCallback(() => {
    const next: Theme = getSnapshot() === "dark" ? "light" : "dark";
    document.documentElement.dataset.theme = next;
    writeStorage("local", THEME_STORAGE_KEY, next);
    listeners.forEach((listener) => listener());
  }, []);
  return { theme, toggle };
}
