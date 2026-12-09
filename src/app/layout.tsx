import type { Metadata, Viewport } from "next";
import { Inter } from "next/font/google";
import { I18nProvider } from "@/lib/i18n/provider";
import { PREFERENCES_BOOT_SCRIPT } from "@/lib/preferences";
import "./globals.css";

// Inter with latin-ext covers Turkish (ğ, ş, ı, İ); self-hosted by next/font at build time.
const uiFont = Inter({
  subsets: ["latin", "latin-ext"],
  variable: "--font-ui",
  display: "swap",
});

const SITE_URL = "https://nurullahmencik.github.io/kariyer-asistani/";
const DESCRIPTION =
  "CV'nizi iş ilanına göre analiz eden, tamamen cihazınızda çalışan yapay zekâ asistanı: uyum skoru, eksik beceriler, ilana özel CV önerileri, ön yazı ve mülakat hazırlığı. Anahtar yok, ücret yok, verileriniz cihazınızdan çıkmaz.";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: "Kariyer Asistanı · Cihazınızda çalışan iş başvuru asistanı",
  description: DESCRIPTION,
  applicationName: "Kariyer Asistanı",
  authors: [{ name: "Nurullah Mencik", url: "https://www.nurullahmencik.com.tr" }],
  openGraph: {
    title: "Kariyer Asistanı",
    description: "On-device AI job application assistant: fit score, skill gaps, CV rewrites, cover letter and interview prep. No key, no cost, no data leaves the browser.",
    type: "website",
    url: SITE_URL,
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f6f7fb" },
    { media: "(prefers-color-scheme: dark)", color: "#0b1020" },
  ],
};

// Static hosting (GitHub Pages) cannot send headers, so the CSP is a <meta> tag. Network access
// is limited to this site and the Hugging Face CDN (the optional semantic model), so CV text
// cannot be sent anywhere. 'wasm-unsafe-eval' lets ONNX Runtime compile its WebAssembly.
// Dev mode needs eval, so the policy is only added to production builds.
const CSP = [
  "default-src 'self'",
  "script-src 'self' 'unsafe-inline' 'wasm-unsafe-eval'",
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob:",
  "font-src 'self' data:",
  "connect-src 'self' https://huggingface.co https://*.huggingface.co https://*.hf.co",
  "worker-src 'self' blob:",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
].join("; ");

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="tr" className={uiFont.variable} suppressHydrationWarning>
      <head>
        {process.env.NODE_ENV === "production" ? <meta httpEquiv="Content-Security-Policy" content={CSP} /> : null}
        <meta name="referrer" content="strict-origin-when-cross-origin" />
        <script dangerouslySetInnerHTML={{ __html: PREFERENCES_BOOT_SCRIPT }} />
      </head>
      <body className="min-h-dvh antialiased">
        <I18nProvider>{children}</I18nProvider>
      </body>
    </html>
  );
}
