import type { ResolvingMetadata } from "next";
import { ComparePage } from "../../compare/compare-page";
import { COMPARE } from "../../compare/content";
import { pageMetadata } from "../../i18n/metadata";

export async function generateMetadata(_props: PageProps<"/comparatif">, parent: ResolvingMetadata) {
  return {
    ...pageMetadata("fr", "compare", { title: COMPARE.fr.title, description: COMPARE.fr.description }, await parent),
    title: { absolute: COMPARE.fr.title },
  };
}

export default function Compare() {
  return <ComparePage locale="fr" />;
}
