/**
 * Brand typography — IBM Plex Sans Arabic, self-hosted.
 *
 * The product used to render in Tahoma here: `tokens.css` pointed every font
 * token at a system stack because "the project does not ship licensed local
 * copies". It does — `Baraq-App/assets/fonts/` has shipped IBM Plex Sans
 * Arabic in the production mobile app since launch, with its SIL Open Font
 * License alongside it (`src/assets/fonts/OFL.txt` is that same licence).
 * OFL 1.1 permits bundling and redistribution, so the student web now renders
 * in the same face as the phone app instead of a different typeface per
 * surface.
 *
 * Local files, not `next/font/google`: the production CSP is `font-src 'self'`
 * (see next.config.ts), and the image must build without reaching a font CDN.
 * `next/font/local` emits the @font-face rules, hashes the files into
 * `/_next/static/media`, preloads them and sets `font-display: swap`, so first
 * paint falls back to the local Arabic stack rather than blocking on the
 * download.
 *
 * Four weights because the UI uses all four (400/500/600/700 — Tailwind
 * `font-medium`, `-semibold`, `-bold`). The six `font-extrabold` call sites
 * resolve to 700; a 800 file would add ~70 KB for a weight six nodes use.
 * Each file is ~70 KB woff2; browsers fetch only the weights a page paints.
 *
 * The files are NOT subsetted. An Arabic face needs its Presentation Forms
 * and the GSUB lookups behind them to shape joined text, and a subsetter that
 * drops them silently breaks ligatures rather than failing loudly.
 */
import localFont from "next/font/local";

const ibmPlexSansArabic = localFont({
  src: [
    { path: "../assets/fonts/IBMPlexSansArabic-Regular.woff2", weight: "400", style: "normal" },
    { path: "../assets/fonts/IBMPlexSansArabic-Medium.woff2", weight: "500", style: "normal" },
    { path: "../assets/fonts/IBMPlexSansArabic-SemiBold.woff2", weight: "600", style: "normal" },
    { path: "../assets/fonts/IBMPlexSansArabic-Bold.woff2", weight: "700", style: "normal" },
  ],
  display: "swap",
  variable: "--font-brand",
  // Keeps the swap from reflowing the page: the fallback is measured against
  // the real face so the two occupy near-identical space.
  adjustFontFallback: "Arial",
  fallback: ["Tahoma", "Arial", "sans-serif"],
});

export const fontVariables = ibmPlexSansArabic.variable;
