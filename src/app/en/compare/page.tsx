import type { ResolvingMetadata } from "next";
import { ComparePage } from "../../compare/compare-page";
import { COMPARE } from "../../compare/content";
import { resolvedPageMetadata } from "../../i18n/metadata";

export function generateMetadata(_props: PageProps<"/en/compare">, parent: ResolvingMetadata) {
  return resolvedPageMetadata("en", "compare", { title: COMPARE.en.title, description: COMPARE.en.description }, parent);
}

export default function Compare() {
  return <ComparePage locale="en" />;
}
