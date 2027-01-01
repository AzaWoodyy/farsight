import type { ResolvingMetadata } from "next";
import { HOW } from "../../how/content";
import { HowPage } from "../../how/how-page";
import { pageMetadata } from "../../i18n/metadata";

export async function generateMetadata(_props: PageProps<"/en/how-it-works">, parent: ResolvingMetadata) {
  return pageMetadata("en", "how", { title: HOW.en.title, description: HOW.en.description }, await parent);
}

export default function How() {
  return <HowPage locale="en" />;
}
