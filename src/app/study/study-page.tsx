import { pageJsonLdScript } from "../brand/json-ld";
import { ContentPage } from "../content-page";
import type { Locale } from "../i18n/locales";
import { STUDY, STUDY_PUBLISHED, studyContent } from "./content";
import { readStudyData } from "./data";

export function StudyPage({ locale }: { locale: Locale }) {
  const raw = readStudyData();
  const data = raw && raw.totalGames > 0 ? raw : null;
  const { title, description, trail, toc } = STUDY[locale];
  const { dated, sections } = studyContent(locale, data);

  const jsonLd = pageJsonLdScript({
    locale,
    page: "study",
    title,
    description,
    datePublished: STUDY_PUBLISHED,
    dateModified: data?.releaseDay ?? undefined,
    article: true,
  });

  return <ContentPage locale={locale} page="study" trail={trail} title={title} dated={dated} toc={toc} sections={sections} wide jsonLd={jsonLd} />;
}
