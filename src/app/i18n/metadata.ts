import type { Metadata, MetadataRoute } from "next";
import { absoluteUrl, SITE } from "../brand/site";
import { COMPETITION_SLUGS, competitionPaths } from "../competitions/catalog";
import { DEFAULT_LOCALE, isPublic, type Locale, OG_LOCALE, PAGES, type PageKey, PATHS, PUBLIC_LOCALES } from "./locales";
import { SHELL } from "./shell";

type ParentImages = Promise<{
  openGraph?: { images?: NonNullable<Metadata["openGraph"]>["images"] } | null;
  twitter?: { images?: NonNullable<Metadata["twitter"]>["images"] } | null;
}>;

function languagesFor(paths: Record<Locale, string>, locale: Locale, url: (path: string) => string): Record<string, string> | undefined {
  if (PUBLIC_LOCALES.length < 2 || !isPublic(locale)) return undefined;

  return Object.fromEntries([...PUBLIC_LOCALES.map((l) => [l, url(paths[l])]), ["x-default", url(paths[DEFAULT_LOCALE])]]);
}

export function rootMetadata(locale: Locale): Metadata {
  const { tagline, description } = SHELL[locale];
  const title = `${SITE.name} · ${tagline}`;

  return {
    metadataBase: new URL(SITE.url),
    title: { default: title, template: `%s · ${SITE.name}` },
    description,
    applicationName: SITE.name,
    openGraph: { type: "website", locale: OG_LOCALE[locale], siteName: SITE.name, title, description, url: PATHS.home[locale] },
    twitter: { card: "summary_large_image", title, description },
    robots: isPublic(locale) ? undefined : { index: false, follow: false },
  };
}

export function routeMetadata(locale: Locale, paths: Record<Locale, string>, text?: { title: string; description: string }): Metadata {
  const path = paths[locale];
  const alternates = { canonical: path, languages: languagesFor(paths, locale, (p) => p) };

  if (!text) return { alternates };

  return {
    ...text,
    alternates,
    openGraph: { type: "website", locale: OG_LOCALE[locale], siteName: SITE.name, ...text, url: path },
    twitter: { card: "summary_large_image", ...text },
  };
}

export async function routeMetadataWithImages(
  locale: Locale,
  paths: Record<Locale, string>,
  text: { title: string; description: string },
  parent: ParentImages,
): Promise<Metadata> {
  const resolved = await parent;
  const path = paths[locale];
  const alternates = { canonical: path, languages: languagesFor(paths, locale, (p) => p) };
  const openGraph: NonNullable<Metadata["openGraph"]> = { type: "website", locale: OG_LOCALE[locale], siteName: SITE.name, ...text, url: path };
  const twitter: NonNullable<Metadata["twitter"]> = { card: "summary_large_image", ...text };
  const ogImages = resolved.openGraph?.images;
  const twitterImages = resolved.twitter?.images;

  if (Array.isArray(ogImages) ? ogImages.length > 0 : ogImages != null) openGraph.images = ogImages;

  if (Array.isArray(twitterImages) ? twitterImages.length > 0 : twitterImages != null) twitter.images = twitterImages;

  return { ...text, alternates, openGraph, twitter };
}

export function pageMetadata(locale: Locale, page: PageKey, text?: { title: string; description: string }): Metadata {
  return routeMetadata(locale, PATHS[page], text);
}

export function sitemapEntries(lastModified: Partial<Record<PageKey, string>> = {}): MetadataRoute.Sitemap {
  const fixed = PAGES.flatMap((page) =>
    PUBLIC_LOCALES.map((locale) => {
      const alternates = languagesFor(PATHS[page], locale, absoluteUrl);

      return { url: absoluteUrl(PATHS[page][locale]), lastModified: lastModified[page], alternates: alternates && { languages: alternates } };
    }),
  );

  const hubs = COMPETITION_SLUGS.flatMap((slug) => {
    const paths = competitionPaths(slug);

    return PUBLIC_LOCALES.map((locale) => {
      const alternates = languagesFor(paths, locale, absoluteUrl);

      return {
        url: absoluteUrl(paths[locale]),
        lastModified: lastModified.competitions,
        alternates: alternates && { languages: alternates },
      };
    });
  });

  return [...fixed, ...hubs];
}
