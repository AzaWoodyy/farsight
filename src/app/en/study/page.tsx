import type { ResolvingMetadata } from "next";
import { pageMetadata } from "../../i18n/metadata";
import { STUDY } from "../../study/content";
import { StudyPage } from "../../study/study-page";

export async function generateMetadata(_props: PageProps<"/en/study">, parent: ResolvingMetadata) {
  return pageMetadata("en", "study", { title: STUDY.en.metaTitle, description: STUDY.en.description }, await parent, "article");
}

export default function Study() {
  return <StudyPage locale="en" />;
}
