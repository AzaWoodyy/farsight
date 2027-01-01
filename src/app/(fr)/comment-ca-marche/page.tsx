import type { ResolvingMetadata } from "next";
import { HOW } from "../../how/content";
import { HowPage } from "../../how/how-page";
import { pageMetadata } from "../../i18n/metadata";

export async function generateMetadata(_props: PageProps<"/comment-ca-marche">, parent: ResolvingMetadata) {
  return pageMetadata("fr", "how", { title: HOW.fr.title, description: HOW.fr.description }, await parent);
}

export default function How() {
  return <HowPage locale="fr" />;
}
