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
  "CV'nizi iş ilanına göre analiz eden yapay zekâ asistanı: uyum skoru, eksik beceriler, ilana özel CV önerileri, ön yazı ve mülakat hazırlığı. Claude API ile, sunucusuz ve kişisel veri saklamadan.";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: "Kariyer Asistanı · Yapay zekâ destekli iş başvuru asistanı",
  description: DESCRIPTION,
  applicationName: "Kariyer Asistanı",
  authors: [{ name: "Nurullah Mencik", url: "https://www.nurullahmencik.com" }],
  openGraph: {
    title: "Kariyer Asistanı",
    description: "AI job application assistant: fit score, skill gaps, CV rewrites, cover letter and interview prep. Built with Next.js and Claude.",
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

// Static hosting (GitHub Pages) cannot send headers, so the CSP is a <meta> tag. Its main job
// here: network requests may only go to this origin and to the Anthropic API, so even an
// injected script could not send a visitor's API key anywhere else. Dev mode needs eval.
const CSP = [
  "default-src 'self'",
  "script-src 'self' 'unsafe-inline'",
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob:",
  "font-src 'self' data:",
  "connect-src 'self' https://api.anthropic.com",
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
