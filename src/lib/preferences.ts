// Server-safe module (no React): shared by the root layout and the client providers.
export const THEME_STORAGE_KEY = "ka-theme";
export const LOCALE_STORAGE_KEY = "ka-locale";

export type Theme = "light" | "dark";

/** Inlined in <head>: applies the saved (or system) theme and language before first paint. */
export const PREFERENCES_BOOT_SCRIPT = `(function(){try{var d=document.documentElement,t=localStorage.getItem("${THEME_STORAGE_KEY}"),l=localStorage.getItem("${LOCALE_STORAGE_KEY}");d.dataset.theme=t==="dark"||t==="light"?t:(matchMedia("(prefers-color-scheme: dark)").matches?"dark":"light");if(l==="en")d.lang="en";}catch(e){}})();`;

export function readStorage(key: string): string | null {
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}

export function writeStorage(key: string, value: string): void {
  try {
    window.localStorage.setItem(key, value);
  } catch {
    // Storage can be unavailable (private mode, blocked site data); the preference just won't persist.
  }
}
