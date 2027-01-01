import Link from "next/link";
import { numberFormat } from "@/lib/locale";
import { COMPETITIONS, type CompetitionGroup, competitionPath, type CompetitionSpec } from "./competitions/catalog";
import { BAND, BAND_HEADING, BAND_LINK } from "./home-band";
import type { Facts } from "./how/facts";
import type { Locale } from "./i18n/locales";
import { SHELL } from "./i18n/shell";

const GROUPS = ["international", "major", "regional"] as const satisfies readonly CompetitionGroup[];

function contextOf(spec: CompetitionSpec, locale: Locale): string {
  const [name, context] = spec.name[locale].split(" — ");
  const text = context ? context.replace(/\s*\(.*\)$/, "") : (name.match(/\((.*)\)$/)?.[1] ?? "");

  return text.replace(/^League of Legends | LoL$/g, "");
}

function gamesOf(spec: CompetitionSpec, facts: Facts): number {
  const members = new Set<string>(spec.members);

  return facts.leagues.reduce((games, league) => (members.has(league.name) ? games + league.official : games), 0);
}

export function HomeCompetitionHubs({ locale, facts }: { locale: Locale; facts: Facts | null }) {
  const text = SHELL[locale].home.hubs;

  return (
    <section aria-labelledby="hubs" className={BAND}>
      <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1">
        <h2 id="hubs" className={BAND_HEADING}>
          {text.heading}
        </h2>
        <Link className={BAND_LINK} href={competitionPath(locale)}>
          {text.all}
        </Link>
      </div>
      <div className="mt-6 grid gap-x-10 gap-y-8 md:grid-cols-2 lg:grid-cols-3">
        {GROUPS.map((group) => (
          <div key={group}>
            <div className="flex items-baseline justify-between gap-4 pb-2 text-xs text-muted">
              <h3 id={`hubs-${group}`}>{text.groups[group]}</h3>
              {facts && <span aria-hidden>{text.games}</span>}
            </div>
            <ul aria-labelledby={`hubs-${group}`} className="border-b border-line">
              {COMPETITIONS.flatMap((spec) =>
                spec.group === group ? (
                  <li key={spec.slug} className="border-t border-line">
                    <Link
                      href={competitionPath(locale, spec.slug)}
                      className="flex min-h-11 items-baseline gap-3 py-2.5 transition-colors hover:text-accent sm:pointer-fine:min-h-9 sm:pointer-fine:py-2"
                    >
                      <span className="shrink-0 text-sm font-semibold" translate="no">
                        {spec.short}
                      </span>
                      <span className="min-w-0 flex-1 text-xs text-muted">{contextOf(spec, locale)}</span>
                      {facts && (
                        <span className="shrink-0 text-sm tabular-nums">
                          {numberFormat(locale, 0).format(gamesOf(spec, facts))}
                          <span className="sr-only"> {text.games}</span>
                        </span>
                      )}
                    </Link>
                  </li>
                ) : (
                  []
                ),
              )}
            </ul>
          </div>
        ))}
      </div>
    </section>
  );
}
