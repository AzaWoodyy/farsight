import type { ResolvingMetadata } from "next";
import { ComparePage } from "../../compare/compare-page";
import { COMPARE } from "../../compare/content";
import { resolvedPageMetadata } from "../../i18n/metadata";

export function generateMetadata(_props: PageProps<"/comparatif">, parent: ResolvingMetadata) {
  return resolvedPageMetadata("fr", "compare", { title: COMPARE.fr.title, description: COMPARE.fr.description }, parent);
}

export default function Compare() {
  return <ComparePage locale="fr" />;
}
