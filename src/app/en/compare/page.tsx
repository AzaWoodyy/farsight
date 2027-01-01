import type { ResolvingMetadata } from "next";
import { ComparePage } from "../../compare/compare-page";
import { COMPARE } from "../../compare/content";
import { pageMetadata } from "../../i18n/metadata";

export async function generateMetadata(_props: PageProps<"/en/compare">, parent: ResolvingMetadata) {
  return {
    ...pageMetadata("en", "compare", { title: COMPARE.en.title, description: COMPARE.en.description }, await parent),
    title: { absolute: COMPARE.en.title },
  };
}

export default function Compare() {
  return <ComparePage locale="en" />;
}
