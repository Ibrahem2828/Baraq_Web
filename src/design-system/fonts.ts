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
 * Three weights, not four. The UI writes all of 400/500/600/700, but a
 * measurement of the home screen on a production build found the four files
 * costing 289 KB against 400 KB of JavaScript — 42% of the script weight for
 * typography, on a product whose students are mostly on slow connections.
 * Dropping the 600 file saves 74 KB on every first load.
 *
 * The `font-semibold` call sites are deliberately left alone. CSS weight
 * matching resolves a 600 request to the next heavier face it has, so they
 * render in Bold, and the classes still say what the design intended. That
 * keeps this a two-line revert: restore the entry below and the file, and
 * every one of them is semibold again with no edit anywhere else.
 *
 * What it costs: wherever semibold sat one step under a bold heading, the two
 * now render the same. The six `font-extrabold` call sites resolve to 700 as
 * before. Each file is ~70 KB woff2; browsers fetch only the weights a page
 * paints.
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
