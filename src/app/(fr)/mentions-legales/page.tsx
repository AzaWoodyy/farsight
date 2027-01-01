import type { ResolvingMetadata } from "next";
import { pageMetadata } from "../../i18n/metadata";
import { LEGAL } from "../../legal/content";
import { LegalPage } from "../../legal/legal-page";

export async function generateMetadata(_props: PageProps<"/mentions-legales">, parent: ResolvingMetadata) {
  return pageMetadata("fr", "legal", { title: LEGAL.fr.title, description: LEGAL.fr.description }, await parent);
}

export default function Legal() {
  return <LegalPage locale="fr" />;
}
