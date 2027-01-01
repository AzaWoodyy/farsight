import type { ResolvingMetadata } from "next";
import { COMPETITION_INDEX_META } from "../../competitions/catalog";
import { CompetitionsIndexPage } from "../../competitions/index-page";
import { pageMetadata } from "../../i18n/metadata";

export const ensureStatic = "navigation";

export async function generateMetadata(_props: PageProps<"/en/competitions">, parent: ResolvingMetadata) {
  return pageMetadata("en", "competitions", { title: COMPETITION_INDEX_META.en.title, description: COMPETITION_INDEX_META.en.description }, await parent);
}

export default function CompetitionsEn() {
  return <CompetitionsIndexPage locale="en" />;
}
