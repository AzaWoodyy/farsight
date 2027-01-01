import Link from "next/link";
import { LEAGUES } from "@/lib/domain/leagues";
import { dateFormat, numberFormat, percent } from "@/lib/locale";
import { competitionIndexJsonLd } from "../brand/json-ld";
import { type Locale, PATHS } from "../i18n/locales";
import { SiteFooter, TEXT_LINK } from "../site-footer";
import { SiteHeader } from "../site-header";
import { COMPETITION_INDEX_META, type CompetitionGroup, COMPETITIONS, competitionPath } from "./catalog";
import { readCompetitionIndex } from "./data";

const GROUPS: readonly CompetitionGroup[] = ["international", "major", "regional"];

const COPY = {
  fr: {
    dated: (day: string) => `Données du ${day}.`,
    fallbackDated: "Données calculées au build depuis la base Farsight.",
    groups: {
      international: "Tournois internationaux",
      major: "Ligues majeures",
      regional: "France et EMEA",
    },
    games: (n: string) => `${n} parties`,
    riotCoverage: (pct: string) => `${pct} détail Riot`,
    noRiot: "sans détail Riot",
    latest: (team: string, year: number | null) => `Dernier titre\u00a0: ${team}${year ? ` (${year})` : ""}`,
    mostTitles: (team: string, count: number) => `Plus titré\u00a0: ${team} (${count})`,
    open: "Ouvrir la fiche →",
    scopeNote: (n: number) => `La base Farsight couvre ${n} compétitions au total depuis 2011.`,
    scopeLink: "Voir le tableau complet de couverture",
    studyJoin: "ou",
    studyLink: "l'étude côté bleu, dragons et or à 15 min",
  },
  en: {
    dated: (day: string) => `Data as of ${day}.`,
    fallbackDated: "Build-time snapshots computed from Farsight's database.",
    groups: {
      international: "International tournaments",
      major: "Major regional leagues",
      regional: "France and EMEA",
    },
    games: (n: string) => `${n} games`,
    riotCoverage: (pct: string) => `${pct} Riot detail`,
    noRiot: "no Riot detail",
    latest: (team: string, year: number | null) => `Latest title: ${team}${year ? ` (${year})` : ""}`,
    mostTitles: (team: string, count: number) => `Most titles: ${team} (${count})`,
    open: "Open hub →",
    scopeNote: (n: number) => `Farsight's database covers ${n} competitions in total since 2011.`,
    scopeLink: "See the full coverage table",
    studyJoin: "or",
    studyLink: "the blue side, dragons and 15-minute gold study",
  },
} as const;

const fmtDay = (locale: Locale, iso: string) => dateFormat(locale, { dateStyle: "long" }).format(new Date(iso));

const fmtCount = (locale: Locale, n: number) => numberFormat(locale, 0).format(n);

export function CompetitionsIndexPage({ locale }: { locale: Locale }) {
  const meta = COMPETITION_INDEX_META[locale];
  const text = COPY[locale];
  const index = readCompetitionIndex();
  const bySlug = new Map(index.hubs.map((entry) => [entry.slug, entry]));
  const released = index.releaseDay ? fmtDay(locale, index.releaseDay) : null;
  const coverageHref = locale === "fr" ? `${PATHS.how.fr}#donnees` : `${PATHS.how.en}#data`;

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-1 flex-col px-4 sm:px-6">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: competitionIndexJsonLd(locale, index.releaseDay) }} />
      <SiteHeader locale={locale} page="competitions" trail={meta.trail} />
      <main id="main" tabIndex={-1} className="flex-1 pt-10 pb-16 text-sm leading-relaxed outline-none sm:pt-16">
        <div className="max-w-[75ch]">
          <h1 className="text-xl leading-snug font-semibold text-balance sm:text-3xl">{meta.heading}</h1>
          <p className="mt-3 text-pretty text-muted">{meta.intro}</p>
          <p className="mt-2 text-xs text-muted">{released ? text.dated(released) : text.fallbackDated}</p>
        </div>

        <div className="mt-10 max-w-4xl space-y-12">
          {GROUPS.map((group) => {
            const items = COMPETITIONS.filter((c) => c.group === group);

            return (
              <section key={group} aria-labelledby={`group-${group}`}>
                <h2 id={`group-${group}`} className="text-xs tracking-widest text-muted uppercase">
                  ── {text.groups[group]}
                </h2>
                <ul className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2">
                  {items.map((spec) => {
                    const stats = bySlug.get(spec.slug);
                    const hasGames = Boolean(stats && stats.games > 0);
                    const riotPct = stats && stats.games > 0 ? Math.round((100 * stats.ingameGames) / stats.games) : 0;
                    const years = stats?.yearFrom && stats.yearTo ? `${stats.yearFrom}–${stats.yearTo}` : null;

                    return (
                      <li key={spec.slug} className="flex">
                        <Link
                          href={competitionPath(locale, spec.slug)}
                          className="press flex w-full flex-col border border-line p-4 hover:border-accent"
                        >
                          <div className="flex items-baseline justify-between gap-3">
                            <span className="text-base font-semibold text-foreground">{spec.short}</span>
                            {years && <span className="text-xs text-muted tabular-nums">{years}</span>}
                          </div>
                          <p className="mt-1 text-xs text-muted">{spec.name[locale]}</p>
                          {hasGames && stats ? (
                            <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-xs tabular-nums">
                              <span>{text.games(fmtCount(locale, stats.games))}</span>
                              <span className={stats.ingameGames === 0 ? "text-accent" : "text-muted"}>
                                {stats.ingameGames === 0 ? text.noRiot : text.riotCoverage(percent(locale, riotPct))}
                              </span>
                            </div>
                          ) : (
                            <p className="mt-3 text-xs text-pretty text-muted">{spec.subtitle[locale]}</p>
                          )}
                          {stats?.latestChampion && (
                            <p className="mt-3 border-t border-dashed border-line pt-2 text-xs text-muted">
                              {text.latest(stats.latestChampion, stats.latestYear)}
                              {stats.mostTitlesTeam && stats.mostTitlesCount > 1 && (
                                <>
                                  {" · "}
                                  {text.mostTitles(stats.mostTitlesTeam, stats.mostTitlesCount)}
                                </>
                              )}
                            </p>
                          )}
                          <span className="mt-auto pt-3 text-xs text-accent">{text.open}</span>
                        </Link>
                      </li>
                    );
                  })}
                </ul>
              </section>
            );
          })}
        </div>

        <p className="mt-12 max-w-[75ch] text-xs text-muted">
          {text.scopeNote(LEAGUES.length)}{" "}
          <Link className={TEXT_LINK} href={coverageHref}>
            {text.scopeLink}
          </Link>{" "}
          {text.studyJoin}{" "}
          <Link className={TEXT_LINK} href={PATHS.study[locale]}>
            {text.studyLink}
          </Link>
          .
        </p>
      </main>
      <SiteFooter locale={locale} />
    </div>
  );
}
