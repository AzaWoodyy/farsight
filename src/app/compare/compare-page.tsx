import { pageJsonLdScript } from "../brand/json-ld";
import { ContentPage } from "../content-page";
import type { Locale } from "../i18n/locales";
import { COMPARE, COMPARE_UPDATED, compareContent } from "./content";

export function ComparePage({ locale }: { locale: Locale }) {
  const { title, description, trail, toc } = COMPARE[locale];
  const { dated, sections } = compareContent(locale);
  const jsonLd = pageJsonLdScript({ locale, page: "compare", title, description, dateModified: COMPARE_UPDATED });

  return <ContentPage locale={locale} page="compare" trail={trail} title={title} dated={dated} toc={toc} sections={sections} wide jsonLd={jsonLd} />;
}
