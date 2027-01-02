import type { ResolvingMetadata } from "next";
import { pageMetadata } from "../../i18n/metadata";
import { STUDY } from "../../study/content";
import { StudyPage } from "../../study/study-page";

export async function generateMetadata(_props: PageProps<"/etude">, parent: ResolvingMetadata) {
  return pageMetadata("fr", "study", { title: STUDY.fr.metaTitle, description: STUDY.fr.description }, await parent, "article");
}

export default function Study() {
  return <StudyPage locale="fr" />;
}
