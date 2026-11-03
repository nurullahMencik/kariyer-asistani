// Server-safe module (no React): shared by the root layout and the client providers.
export const THEME_STORAGE_KEY = "ka-theme";
export const LOCALE_STORAGE_KEY = "ka-locale";

export type Theme = "light" | "dark";

/** Inlined in <head>: applies the saved (or system) theme and language before first paint. */
export const PREFERENCES_BOOT_SCRIPT = `(function(){try{var d=document.documentElement,t=localStorage.getItem("${THEME_STORAGE_KEY}"),l=localStorage.getItem("${LOCALE_STORAGE_KEY}");d.dataset.theme=t==="dark"||t==="light"?t:(matchMedia("(prefers-color-scheme: dark)").matches?"dark":"light");if(l==="en")d.lang="en";}catch(e){}})();`;

export function readStorage(storage: "local" | "session", key: string): string | null {
  try {
    return (storage === "local" ? window.localStorage : window.sessionStorage).getItem(key);
  } catch {
    return null;
  }
}

export function writeStorage(storage: "local" | "session", key: string, value: string | null): void {
  try {
    const target = storage === "local" ? window.localStorage : window.sessionStorage;
    if (value === null) target.removeItem(key);
    else target.setItem(key, value);
  } catch {
    // Storage can be unavailable (private mode, blocked site data); the preference just won't persist.
  }
}
