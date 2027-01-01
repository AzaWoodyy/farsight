import type { Metadata, ResolvingMetadata } from "next";
import { COMPETITION_INDEX_META, competitionPaths } from "../../competitions/catalog";
import { CompetitionsIndexPage } from "../../competitions/index-page";
import { routeMetadataWithImages } from "../../i18n/metadata";

export const ensureStatic = "navigation";

export async function generateMetadata(_props: PageProps<"/en/competitions">, parent: ResolvingMetadata): Promise<Metadata> {
  return routeMetadataWithImages("en", competitionPaths(), {
    title: COMPETITION_INDEX_META.en.title,
    description: COMPETITION_INDEX_META.en.description,
  }, parent);
}

export default function CompetitionsEn() {
  return <CompetitionsIndexPage locale="en" />;
}
