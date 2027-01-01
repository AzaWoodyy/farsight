import { howJsonLdScript } from "../brand/json-ld";
import { ContentPage } from "../content-page";
import type { Locale } from "../i18n/locales";
import { HOW, howContent } from "./content";
import { readFacts } from "./facts";

export function HowPage({ locale }: { locale: Locale }) {
  const { title, description, trail, toc } = HOW[locale];
  const facts = readFacts();
  const { dated, sections } = howContent(locale, facts);

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: howJsonLdScript(locale, title, description, facts.releaseDay ?? undefined) }}
      />
      <ContentPage locale={locale} page="how" trail={trail} title={title} dated={dated} toc={toc} sections={sections} />
    </>
  );
}
