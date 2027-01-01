import type { ResolvingMetadata } from "next";
import { resolvedPageMetadata } from "../../i18n/metadata";
import { STUDY } from "../../study/content";
import { StudyPage } from "../../study/study-page";

export function generateMetadata(_props: PageProps<"/en/study">, parent: ResolvingMetadata) {
  return resolvedPageMetadata("en", "study", { title: STUDY.en.title, description: STUDY.en.description }, parent, "article");
}

export default function Study() {
  return <StudyPage locale="en" />;
}
