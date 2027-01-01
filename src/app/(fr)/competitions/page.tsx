import type { Metadata, ResolvingMetadata } from "next";
import { COMPETITION_INDEX_META, competitionPaths } from "../../competitions/catalog";
import { CompetitionsIndexPage } from "../../competitions/index-page";
import { routeMetadataWithImages } from "../../i18n/metadata";

export const ensureStatic = "navigation";

export async function generateMetadata(_props: PageProps<"/competitions">, parent: ResolvingMetadata): Promise<Metadata> {
  return routeMetadataWithImages("fr", competitionPaths(), {
    title: COMPETITION_INDEX_META.fr.title,
    description: COMPETITION_INDEX_META.fr.description,
  }, parent);
}

export default function CompetitionsFr() {
  return <CompetitionsIndexPage locale="fr" />;
}
