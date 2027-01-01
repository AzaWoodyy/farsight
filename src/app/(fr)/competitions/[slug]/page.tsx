import type { Metadata, ResolvingMetadata } from "next";
import { notFound } from "next/navigation";
import { COMPETITION_SLUGS, competitionPaths, competitionSpec } from "../../../competitions/catalog";
import { CompetitionHubPage } from "../../../competitions/hub-page";
import { routeMetadataWithImages } from "../../../i18n/metadata";

export const ensureStatic = "navigation";

export function generateStaticParams() {
  return COMPETITION_SLUGS.map((slug) => ({ slug }));
}

export async function generateMetadata(
  { params }: PageProps<"/competitions/[slug]">,
  parent: ResolvingMetadata,
): Promise<Metadata> {
  const { slug } = await params;
  const spec = competitionSpec(slug);

  if (!spec) notFound();

  return routeMetadataWithImages(
    "fr",
    competitionPaths(spec.slug),
    {
      title: spec.metaTitle.fr,
      description: spec.metaDescription.fr,
    },
    parent,
  );
}

export default async function CompetitionFr({ params }: PageProps<"/competitions/[slug]">) {
  const { slug } = await params;
  const spec = competitionSpec(slug);

  if (!spec) notFound();

  return <CompetitionHubPage locale="fr" spec={spec} />;
}
