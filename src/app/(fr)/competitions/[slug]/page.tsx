import type { ResolvingMetadata } from "next";
import { notFound } from "next/navigation";
import { COMPETITION_SLUGS, competitionPaths, competitionSpec } from "../../../competitions/catalog";
import { CompetitionHubPage } from "../../../competitions/hub-page";
import { routeMetadata } from "../../../i18n/metadata";

export const ensureStatic = "navigation";

export function generateStaticParams() {
  return COMPETITION_SLUGS.map((slug) => ({ slug }));
}

export async function generateMetadata({ params }: PageProps<"/competitions/[slug]">, parent: ResolvingMetadata) {
  const { slug } = await params;
  const spec = competitionSpec(slug);

  if (!spec) notFound();

  return routeMetadata("fr", competitionPaths(spec.slug), { title: spec.metaTitle.fr, description: spec.metaDescription.fr }, await parent);
}

export default async function CompetitionFr({ params }: PageProps<"/competitions/[slug]">) {
  const { slug } = await params;
  const spec = competitionSpec(slug);

  if (!spec) notFound();

  return <CompetitionHubPage locale="fr" spec={spec} />;
}
