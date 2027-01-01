import type { ResolvingMetadata } from "next";
import { resolvedPageMetadata } from "../../i18n/metadata";
import { STUDY } from "../../study/content";
import { StudyPage } from "../../study/study-page";

export function generateMetadata(_props: PageProps<"/etude">, parent: ResolvingMetadata) {
  return resolvedPageMetadata("fr", "study", { title: STUDY.fr.title, description: STUDY.fr.description }, parent, "article");
}

export default function Study() {
  return <StudyPage locale="fr" />;
}
