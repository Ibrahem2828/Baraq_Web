import type { Metadata, Viewport } from "next";
import { headers } from "next/headers";
import { notFound } from "next/navigation";
import { NextIntlClientProvider, hasLocale } from "next-intl";
import { getMessages, getTranslations, setRequestLocale } from "next-intl/server";
import { routing, localeDirection, type AppLocale } from "@/i18n/routing";
import { resolveRouteMetadata, type ResolvedRouteMetadata } from "@/config/routes";
import { PATHNAME_HEADER } from "@/lib/routing/pathname-header";
import { fontVariables } from "@/design-system/fonts";
import { ThemeScript } from "@/design-system/ThemeScript";
import { publicEnv } from "@/config/env.public";
import { Providers } from "../providers";
import "../globals.css";

/** Existing site-wide description, kept as the fallback when no route matches. */
const FALLBACK_DESCRIPTION = "برّاق — رفيقك الذكي في رحلتك التعليمية";

export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }));
}

/**
 * Per-route document metadata. The proxy forwards the locale-prefixed
 * pathname in `x-pathname`; the typed route registry (`src/config/routes.ts`)
 * maps it to the route's localized title/description. Without the header, an
 * unknown path, or missing messages it degrades to the previous site-wide
 * defaults. Reading request headers opts the locale layout into dynamic
 * rendering, which is what lets one layout title every page accurately.
 */
export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const appName = publicEnv.NEXT_PUBLIC_APP_NAME;
  const requestHeaders = await headers();
  const pathname = requestHeaders.get(PATHNAME_HEADER);

  let resolved: ResolvedRouteMetadata = {
    routeId: null,
    title: appName,
    description: FALLBACK_DESCRIPTION,
  };

  if (hasLocale(routing.locales, locale)) {
    try {
      const t = await getTranslations({ locale });
      const localizedAppName = t("common.appName");
      resolved = resolveRouteMetadata({
        pathname,
        locales: routing.locales,
        translate: (key) => t(key as Parameters<typeof t>[0]),
        appName: localizedAppName,
        fallbackTitle: localizedAppName,
        fallbackDescription: t("meta.defaultDescription"),
      });
    } catch {
      // Missing messages or an unexpected request context: keep the defaults.
    }
  }

  return {
    metadataBase: new URL(publicEnv.NEXT_PUBLIC_SITE_URL),
    title: resolved.routeId
      ? { absolute: resolved.title }
      : { default: appName, template: `%s · ${appName}` },
    description: resolved.description,
    icons: { icon: "/favicon.ico" },
  };
}

// `viewportFit: "cover"` lets the page draw under a phone's notch and home
// indicator (iOS Safari, and a native WebView shell); the shell pads itself
// with `env(safe-area-inset-*)` so nothing interactive sits there. Pinch
// zoom stays enabled.
export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f5f3fb" },
    { media: "(prefers-color-scheme: dark)", color: "#0b0e1a" },
  ],
};

export default async function LocaleLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) {
    notFound();
  }

  setRequestLocale(locale);
  const messages = await getMessages();
  const direction = localeDirection[locale as AppLocale];

  return (
    <html lang={locale} dir={direction} className={fontVariables} suppressHydrationWarning>
      <head>
        <ThemeScript />
      </head>
      <body>
        <NextIntlClientProvider messages={messages}>
          <Providers>{children}</Providers>
        </NextIntlClientProvider>
      </body>
    </html>
  );
}
