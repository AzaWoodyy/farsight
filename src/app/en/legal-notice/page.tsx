import type { ResolvingMetadata } from "next";
import { pageMetadata } from "../../i18n/metadata";
import { LEGAL } from "../../legal/content";
import { LegalPage } from "../../legal/legal-page";

export async function generateMetadata(_props: PageProps<"/en/legal-notice">, parent: ResolvingMetadata) {
  return pageMetadata("en", "legal", { title: LEGAL.en.title, description: LEGAL.en.description }, await parent);
}

export default function Legal() {
  return <LegalPage locale="en" />;
}
