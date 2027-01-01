import type { ResolvingMetadata } from "next";
import { COMPETITION_INDEX_META } from "../../competitions/catalog";
import { CompetitionsIndexPage } from "../../competitions/index-page";
import { pageMetadata } from "../../i18n/metadata";

export const ensureStatic = "navigation";

export async function generateMetadata(_props: PageProps<"/competitions">, parent: ResolvingMetadata) {
  return pageMetadata("fr", "competitions", { title: COMPETITION_INDEX_META.fr.title, description: COMPETITION_INDEX_META.fr.description }, await parent);
}

export default function CompetitionsFr() {
  return <CompetitionsIndexPage locale="fr" />;
}
