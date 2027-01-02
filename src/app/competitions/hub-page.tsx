import Link from "next/link";
import { dateFormat, NO_DATA, numberFormat, percent } from "@/lib/locale";
import { SITE } from "../brand/site";
import { competitionHubJsonLd } from "../brand/json-ld";
import { EntityIcon } from "../entity-icon";
import { type Locale, PATHS } from "../i18n/locales";
import { questionPath } from "../question-link";
import { CC_BY_SA_URL, SiteFooter, TEXT_LINK } from "../site-footer";
import { SiteHeader } from "../site-header";
import { COMPETITIONS, type CompetitionSpec, competitionPath, competitionPaths } from "./catalog";
import { readCompetitionHub } from "./data";
import type { ChampionHighlight, CompetitionHub } from "./schema";

const COPY = {
  fr: {
    breadcrumbLabel: "Fil d'Ariane",
    competitions: "Compétitions",
    trailPrefix: "compétitions",
    tocLabel: "Sommaire",
    dated: (day: string) => `Données du ${day}.`,
    fallbackDated: "Aperçu généré sans base de données disponible au build.",
    fallbackNote:
      "Les tableaux chiffrés ne sont pas inclus dans ce build (base non configurée). Les questions ci-dessous interrogent directement Farsight.",
    sections: {
      overview: { id: "apercu", label: "Aperçu et couverture" },
      standings: { id: "palmares", label: "Palmarès" },
      champions: { id: "meta", label: "Méta des champions" },
      records: { id: "records", label: "Records sur une partie" },
      objectives: { id: "dragons", label: "Dragons et côtés" },
      sidesOnly: { id: "cotes", label: "Côtés de la carte" },
      ask: { id: "questions", label: "Demander à Farsight" },
      sources: { id: "sources", label: "Sources" },
    },
    stats: {
      years: "Saisons",
      games: "Parties (hors qualifications)",
      riot: "Détail Riot",
      duration: "Durée moyenne",
      noRiot: "Aucun fichier Riot",
      fromYear: (year: number) => `dès ${year}`,
      seasons: (n: number) => `${n} saison${n > 1 ? "s" : ""}`,
      gamesCount: (n: string) => `${n} parties`,
    },
    familyHeading: "Ligues regroupées dans cette fiche",
    familyLeague: "Ligue",
    familyGames: "Parties",
    familyRiot: "Avec détail Riot",
    lplCaveatTitle: "Données Riot absentes pour la LPL",
    lplCaveatBody:
      "Leaguepedia n'héberge aucun fichier de partie Riot pour la ligue chinoise. Les résultats, drafts, classements et feuilles de match de fin de partie sont complets ; l'or, l'expérience et les CS à 15 min, les premiers objectifs, les dragons par élément et les timelines ne sont pas disponibles et ne sont jamais estimés.",
    limitsLink: "Voir les limites détaillées",
    partialRiotNote: (year: number, ingame: string, total: string) =>
      `Détail Riot disponible à partir de ${year} (${ingame} parties sur ${total}, hors qualifications).`,
    standings: {
      leaders: (n: number) => (n === 1 ? "Équipe la plus titrée" : "Équipes les plus titrées"),
      titles: (n: number) => `${n} titre${n > 1 ? "s" : ""}`,
      caption: (shown: number, total: number) =>
        shown < total ? `${shown} éditions les plus récentes sur ${total}.` : `${total} éditions recensées.`,
      year: "Année",
      tournament: "Tournoi",
      winner: "Vainqueur",
      runnerUp: "Finaliste",
    },
    champions: {
      seasonBadge: (season: number, games: string) => `Saison ${season} · ${games} parties`,
      allTimeBadge: (games: string) => `Toutes saisons · ${games} parties`,
      mostPicked: "Plus joué",
      mostBanned: "Plus banni",
      bestWinrate: "Meilleur winrate",
      picks: (n: number) => `${n} picks`,
      bans: (n: number) => `${n} bans`,
      winrate: (pct: string) => `${pct} victoires`,
      caption: "Top 10 des champions par taux de présence (picks + bans).",
      rank: "#",
      champion: "Champion",
      colPicks: "Picks",
      colBans: "Bans",
      colPresence: "Présence",
      colWinrate: "Win %",
      colKda: "KDA",
    },
    records: {
      caption: "Meilleures performances individuelles en kills sur une partie.",
      rank: "#",
      player: "Joueur",
      champion: "Champion",
      match: "Match",
      event: "Édition",
      kills: "Kills",
      kda: "K/D/A",
      duration: "Durée",
      vs: "contre",
    },
    sides: {
      heading: "Victoires par côté",
      blue: "Côté bleu",
      red: "Côté rouge",
      basedOn: (games: string) => `Calculé sur ${games} parties de compétition (hors qualifications).`,
    },
    dragons: {
      heading: "Dragons et âmes du dragon",
      total: (n: string, elder: string) => `${n} dragons pris (dont ${elder} ancestraux)`,
      soulRate: (pct: string, souls: string, games: string) => `Âme prise dans ${pct} des parties (${souls} / ${games})`,
      soulWin: (pct: string) => `Taux de victoire avec l'âme : ${pct}`,
      caption: "Répartition des dragons pris et taux de victoire avec chaque âme.",
      dragon: "Dragon",
      taken: "Pris",
      share: "Part",
      souls: "Âmes",
      soulWins: "Victoires",
      soulWinrate: "Win % âme",
    },
    studyLink: "Comparer sur toutes les ligues dans l'étude (côté bleu, dragons, or à 15 min) →",
    ask: {
      intro: "Clique sur une question pour l'exécuter en direct dans Farsight :",
    },
    sources: {
      notice: "Données dérivées de Leaguepedia sous licence",
      riotData: "Leaguepedia — données Riot des parties (PostgameJsonMetadata)",
      others: "Autres compétitions",
    },
  },
  en: {
    breadcrumbLabel: "Breadcrumb",
    competitions: "Competitions",
    trailPrefix: "competitions",
    tocLabel: "Contents",
    dated: (day: string) => `Data as of ${day}.`,
    fallbackDated: "Preview built without a reachable database at build time.",
    fallbackNote:
      "Precomputed figures are omitted in this build (database not configured). Use the questions below to query Farsight directly.",
    sections: {
      overview: { id: "overview", label: "Overview & coverage" },
      standings: { id: "standings", label: "Title history" },
      champions: { id: "champions", label: "Champion meta" },
      records: { id: "records", label: "Single-game records" },
      objectives: { id: "dragons", label: "Dragons & map sides" },
      sidesOnly: { id: "sides", label: "Map sides" },
      ask: { id: "ask", label: "Ask Farsight" },
      sources: { id: "sources", label: "Sources" },
    },
    stats: {
      years: "Seasons",
      games: "Games (qualifiers excluded)",
      riot: "Riot detail",
      duration: "Avg. duration",
      noRiot: "No Riot JSON",
      fromYear: (year: number) => `from ${year}`,
      seasons: (n: number) => `${n} season${n === 1 ? "" : "s"}`,
      gamesCount: (n: string) => `${n} games`,
    },
    familyHeading: "Leagues combined in this hub",
    familyLeague: "League",
    familyGames: "Games",
    familyRiot: "With Riot detail",
    lplCaveatTitle: "No Riot in-game data for the LPL",
    lplCaveatBody:
      "Leaguepedia hosts no Riot game JSON files for China's LPL. Match results, drafts, standings and end-of-game scoreboards are complete; gold, XP and CS at 15 min, first objectives, dragon elements and timelines are unavailable and never approximated.",
    limitsLink: "Read the data limits",
    partialRiotNote: (year: number, ingame: string, total: string) =>
      `Riot in-game detail starts in ${year} (${ingame} out of ${total} games, qualifiers excluded).`,
    standings: {
      leaders: (n: number) => (n === 1 ? "Most titled team" : "Most titled teams"),
      titles: (n: number) => `${n} title${n === 1 ? "" : "s"}`,
      caption: (shown: number, total: number) =>
        shown < total ? `${shown} most recent editions out of ${total}.` : `${total} editions recorded.`,
      year: "Year",
      tournament: "Tournament",
      winner: "Winner",
      runnerUp: "Runner-up",
    },
    champions: {
      seasonBadge: (season: number, games: string) => `${season} season · ${games} games`,
      allTimeBadge: (games: string) => `All-time · ${games} games`,
      mostPicked: "Most picked",
      mostBanned: "Most banned",
      bestWinrate: "Highest win rate",
      picks: (n: number) => `${n} picks`,
      bans: (n: number) => `${n} bans`,
      winrate: (pct: string) => `${pct} win rate`,
      caption: "Top 10 champions by draft presence (picks + bans).",
      rank: "#",
      champion: "Champion",
      colPicks: "Picks",
      colBans: "Bans",
      colPresence: "Presence",
      colWinrate: "Win %",
      colKda: "KDA",
    },
    records: {
      caption: "Top single-game kill performances recorded in this competition.",
      rank: "#",
      player: "Player",
      champion: "Champion",
      match: "Matchup",
      event: "Edition",
      kills: "Kills",
      kda: "K/D/A",
      duration: "Duration",
      vs: "vs",
    },
    sides: {
      heading: "Win rate by map side",
      blue: "Blue side",
      red: "Red side",
      basedOn: (games: string) => `Computed over ${games} main-stage games (qualifiers excluded).`,
    },
    dragons: {
      heading: "Dragons & dragon souls",
      total: (n: string, elder: string) => `${n} dragons taken (incl. ${elder} elder)`,
      soulRate: (pct: string, souls: string, games: string) => `Soul claimed in ${pct} of games (${souls} / ${games})`,
      soulWin: (pct: string) => `Win rate with dragon soul: ${pct}`,
      caption: "Dragon kills by element and win rate when claiming each soul.",
      dragon: "Dragon",
      taken: "Taken",
      share: "Share",
      souls: "Souls",
      soulWins: "Wins",
      soulWinrate: "Soul win %",
    },
    studyLink: "Compare across all leagues in the study (blue side, dragons, gold at 15 min) →",
    ask: {
      intro: "Click any question to run it live in Farsight:",
    },
    sources: {
      notice: "Data derived from Leaguepedia under",
      riotData: "Leaguepedia — Riot game data (PostgameJsonMetadata)",
      others: "Other competitions",
    },
  },
} as const;

const fmtInt = (locale: Locale, n: number) => numberFormat(locale, 0).format(n);

const fmtDec = (locale: Locale, n: number, digits = 1, minDigits = 0) => numberFormat(locale, digits, minDigits).format(n);

const fmtDay = (locale: Locale, iso: string) => dateFormat(locale, { dateStyle: "long" }).format(new Date(iso));

const fmtClock = (seconds: number) => `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;

const prose = (locale: Locale, text: string) => (locale === "fr" ? text.replace(/(\d) *%/g, "$1\u00a0%") : text);

const pctOf = (part: number, whole: number) => (whole > 0 ? Math.round((1000 * part) / whole) / 10 : 0);

function HighlightCard({
  label,
  detail,
  champion,
}: {
  label: string;
  detail: string;
  champion: ChampionHighlight;
}) {
  return (
    <div className="flex items-center gap-3 border border-line p-3">
      {champion.icon && <EntityIcon src={champion.icon} size={36} />}
      <div className="min-w-0">
        <div className="text-xs text-muted">{label}</div>
        <div className="truncate font-semibold" translate="no">
          {champion.champion}
        </div>
        <div className="text-xs text-muted tabular-nums">{detail}</div>
      </div>
    </div>
  );
}

function SideSplit({ locale, hub }: { locale: Locale; hub: CompetitionHub }) {
  const text = COPY[locale].sides;
  const decided = hub.coverage.blueWins + hub.coverage.redWins;

  if (decided === 0) return null;
  const bluePct = pctOf(hub.coverage.blueWins, decided);
  const redPct = Math.round((100 - bluePct) * 10) / 10;

  return (
    <div className="max-w-2xl border border-line p-4">
      <div className="flex items-baseline justify-between gap-4 text-xs">
        <span className="font-semibold text-blue">
          {text.blue} · {percent(locale, fmtDec(locale, bluePct))}
        </span>
        <span className="font-semibold text-red">
          {percent(locale, fmtDec(locale, redPct))} · {text.red}
        </span>
      </div>
      <div aria-hidden className="mt-2 flex h-2 gap-0.5">
        <span className="bg-blue" style={{ flexGrow: hub.coverage.blueWins }} />
        <span className="bg-red" style={{ flexGrow: hub.coverage.redWins }} />
      </div>
      <p className="mt-2 text-xs text-muted tabular-nums">{text.basedOn(fmtInt(locale, decided))}</p>
    </div>
  );
}

export function CompetitionHubPage({ locale, spec }: { locale: Locale; spec: CompetitionSpec }) {
  const hub = readCompetitionHub(spec.slug);
  const text = COPY[locale];
  const released = hub.releaseDay ? fmtDay(locale, hub.releaseDay) : null;
  const limitsHref = locale === "fr" ? `${PATHS.how.fr}#limites` : `${PATHS.how.en}#limits`;
  const hasRiot = hub.coverage.ingameGames > 0;
  const riotShare = hub.coverage.games > 0 ? Math.round((100 * hub.coverage.ingameGames) / hub.coverage.games) : 0;
  const objectivesSection = hub.dragons ? text.sections.objectives : text.sections.sidesOnly;

  const toc = [
    text.sections.overview,
    ...(hub.standings.editions.length ? [text.sections.standings] : []),
    ...(hub.champions.rows.length ? [text.sections.champions] : []),
    ...(hub.records.rows.length ? [text.sections.records] : []),
    ...(hub.hasData ? [objectivesSection] : []),
    text.sections.ask,
    text.sections.sources,
  ];

  const cell = "border-b border-line px-3 py-2 align-middle";
  const figure = `${cell} text-right tabular-nums whitespace-nowrap`;

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-1 flex-col px-4 sm:px-6">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: competitionHubJsonLd(locale, spec, hub.releaseDay) }} />
      <SiteHeader locale={locale} page="competitions" trail={`${text.trailPrefix} / ${spec.slug}`} switchTo={competitionPaths(spec.slug)} />
      <main id="main" tabIndex={-1} className="flex-1 pt-8 pb-16 text-sm leading-relaxed outline-none sm:pt-14">
        <div className="max-w-[75ch]">
          <nav aria-label={text.breadcrumbLabel} className="text-xs text-muted">
            <ol className="flex flex-wrap items-center gap-x-1.5 gap-y-1">
              <li>
                <Link className={`tap ${TEXT_LINK}`} href={PATHS.home[locale]}>
                  {SITE.name}
                </Link>
              </li>
              <li aria-hidden>/</li>
              <li>
                <Link className={`tap ${TEXT_LINK}`} href={competitionPath(locale)}>
                  {text.competitions}
                </Link>
              </li>
              <li aria-hidden>/</li>
              <li aria-current="page" className="text-foreground">
                {spec.short}
              </li>
            </ol>
          </nav>
          <h1 className="mt-4 text-xl leading-snug font-semibold text-balance sm:text-3xl">{spec.heading[locale]}</h1>
          <p className="mt-3 text-pretty text-muted">{spec.subtitle[locale]}</p>
          <p className="mt-2 text-xs text-muted">{released ? text.dated(released) : text.fallbackDated}</p>

          <nav aria-label={text.tocLabel} className="mt-6">
            <ul className="flex flex-wrap gap-x-5 gap-y-1 text-xs">
              {toc.map((item) => (
                <li key={item.id}>
                  <a className={`tap ${TEXT_LINK}`} href={`#${item.id}`}>
                    {item.label}
                  </a>
                </li>
              ))}
            </ul>
          </nav>
        </div>

        <section aria-labelledby={text.sections.overview.id} className="mt-10 space-y-4">
          <h2 id={text.sections.overview.id} className="scroll-mt-6 text-xs tracking-widest text-muted uppercase">
            ── {text.sections.overview.label}
          </h2>

          {!hub.hasData ? (
            <p className="max-w-[75ch] border-l-2 border-line pl-4 text-xs text-muted">{text.fallbackNote}</p>
          ) : (
            <>
              <dl className="grid max-w-4xl grid-cols-2 gap-3 sm:grid-cols-4">
                <div className="border border-line p-3">
                  <dt className="text-xs text-muted">{text.stats.years}</dt>
                  <dd className="mt-1 text-lg font-semibold tabular-nums">
                    {hub.coverage.yearFrom && hub.coverage.yearTo ? `${hub.coverage.yearFrom}–${hub.coverage.yearTo}` : NO_DATA[locale]}
                  </dd>
                  <dd className="text-xs text-muted tabular-nums">{text.stats.seasons(hub.coverage.seasons)}</dd>
                </div>
                <div className="border border-line p-3">
                  <dt className="text-xs text-muted">{text.stats.games}</dt>
                  <dd className="mt-1 text-lg font-semibold tabular-nums">{fmtInt(locale, hub.coverage.games)}</dd>
                  <dd className="text-xs text-muted">Leaguepedia</dd>
                </div>
                <div className="border border-line p-3">
                  <dt className="text-xs text-muted">{text.stats.riot}</dt>
                  <dd className={`mt-1 text-lg font-semibold tabular-nums ${hasRiot ? "" : "text-accent"}`}>
                    {hasRiot ? percent(locale, riotShare) : "0"}
                  </dd>
                  <dd className="text-xs text-muted tabular-nums">
                    {hasRiot
                      ? `${fmtInt(locale, hub.coverage.ingameGames)}${hub.coverage.firstIngameYear ? ` · ${text.stats.fromYear(hub.coverage.firstIngameYear)}` : ""}`
                      : text.stats.noRiot}
                  </dd>
                </div>
                <div className="border border-line p-3">
                  <dt className="text-xs text-muted">{text.stats.duration}</dt>
                  <dd className="mt-1 text-lg font-semibold tabular-nums">
                    {hub.coverage.avgLengthS ? fmtClock(hub.coverage.avgLengthS) : NO_DATA[locale]}
                  </dd>
                  <dd className="text-xs text-muted tabular-nums">
                    {hub.coverage.mainStageGames > 0 ? text.stats.gamesCount(fmtInt(locale, hub.coverage.mainStageGames)) : NO_DATA[locale]}
                  </dd>
                </div>
              </dl>

              {!hasRiot ? (
                <div className="max-w-[75ch] border-l-2 border-accent pl-4 text-xs leading-relaxed">
                  <p className="font-semibold text-foreground">{text.lplCaveatTitle}</p>
                  <p className="mt-1 text-pretty text-muted">
                    {text.lplCaveatBody}{" "}
                    <Link className={TEXT_LINK} href={limitsHref}>
                      {text.limitsLink}
                    </Link>
                    .
                  </p>
                </div>
              ) : (
                hub.coverage.ingameGames < hub.coverage.games &&
                hub.coverage.firstIngameYear && (
                  <p className="max-w-[75ch] text-xs text-muted">
                    {text.partialRiotNote(
                      hub.coverage.firstIngameYear,
                      fmtInt(locale, hub.coverage.ingameGames),
                      fmtInt(locale, hub.coverage.games),
                    )}
                  </p>
                )
              )}

              {hub.coverage.members.length > 1 && (
                <div className="max-w-2xl overflow-x-auto border border-line">
                  <table className="w-full border-collapse text-left text-xs">
                    <caption className="border-b border-line px-3 py-2 text-left text-muted">{text.familyHeading}</caption>
                    <thead>
                      <tr className="text-muted">
                        <th scope="col" className={`${cell} font-normal`}>
                          {text.familyLeague}
                        </th>
                        <th scope="col" className={`${figure} font-normal`}>
                          {text.familyGames}
                        </th>
                        <th scope="col" className={`${figure} font-normal`}>
                          {text.familyRiot}
                        </th>
                      </tr>
                    </thead>
                    <tbody>
                      {hub.coverage.members.map((m) => (
                        <tr key={m.name} className="last:[&_td]:border-0 last:[&_th]:border-0">
                          <th scope="row" className={`${cell} font-normal`}>
                            {m.short} <span className="text-muted">· {m.name}</span>
                          </th>
                          <td className={figure}>{fmtInt(locale, m.games)}</td>
                          <td className={figure}>{fmtInt(locale, m.ingame)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </>
          )}
        </section>

        {hub.standings.editions.length > 0 && (
          <section aria-labelledby={text.sections.standings.id} className="mt-12 space-y-4">
            <h2 id={text.sections.standings.id} className="scroll-mt-6 text-xs tracking-widest text-muted uppercase">
              ── {text.sections.standings.label}
            </h2>
            {hub.standings.summary[locale] && (
              <p className="max-w-[75ch] text-pretty">{prose(locale, hub.standings.summary[locale])}</p>
            )}

            {hub.standings.leaders.length > 0 && (
              <div>
                <h3 className="text-xs text-muted">{text.standings.leaders(hub.standings.leaders.length)}</h3>
                <ul className="mt-2 flex flex-wrap gap-2">
                  {hub.standings.leaders.map((leader) => (
                    <li key={leader.team} className="inline-flex items-center gap-2 border border-line px-3 py-1.5 text-xs">
                      {leader.icon && <EntityIcon src={leader.icon} size={20} tone={leader.tone ?? undefined} />}
                      <span className="font-semibold" translate="no">
                        {leader.team}
                      </span>
                      <span className="text-muted tabular-nums">{text.standings.titles(leader.titles)}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            <div className="max-w-4xl overflow-x-auto border border-line">
              <table className="w-full border-collapse text-left text-xs">
                <caption className="border-b border-line px-3 py-2 text-left text-muted">
                  {text.standings.caption(hub.standings.editions.length, hub.standings.totalEvents)}
                </caption>
                <thead>
                  <tr className="text-muted">
                    <th scope="col" className={`${cell} font-normal`}>
                      {text.standings.year}
                    </th>
                    <th scope="col" className={`${cell} font-normal`}>
                      {text.standings.tournament}
                    </th>
                    <th scope="col" className={`${cell} font-normal`}>
                      {text.standings.winner}
                    </th>
                    <th scope="col" className={`${cell} font-normal`}>
                      {text.standings.runnerUp}
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {hub.standings.editions.map((edition) => (
                    <tr key={`${edition.year}-${edition.tournament}`} className="last:[&_td]:border-0">
                      <td className={`${cell} tabular-nums`}>{edition.year}</td>
                      <td className={cell}>{edition.tournament}</td>
                      <td className={`${cell} font-semibold text-accent`} translate="no">
                        {edition.winner}
                      </td>
                      <td className={`${cell} text-muted`} translate="no">
                        {edition.runnerUp}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        )}

        {hub.champions.rows.length > 0 && (
          <section aria-labelledby={text.sections.champions.id} className="mt-12 space-y-4">
            <div className="flex flex-wrap items-baseline justify-between gap-2 max-w-4xl">
              <h2 id={text.sections.champions.id} className="scroll-mt-6 text-xs tracking-widest text-muted uppercase">
                ── {text.sections.champions.label}
              </h2>
              <span className="text-xs text-muted tabular-nums">
                {hub.champions.season
                  ? text.champions.seasonBadge(hub.champions.season, fmtInt(locale, hub.champions.games))
                  : text.champions.allTimeBadge(fmtInt(locale, hub.champions.games))}
              </span>
            </div>

            {hub.champions.summary[locale] && (
              <p className="max-w-[75ch] text-pretty">{prose(locale, hub.champions.summary[locale])}</p>
            )}

            {(hub.champions.mostPicked || hub.champions.mostBanned || hub.champions.bestWinrate) && (
              <div className="grid max-w-4xl grid-cols-1 gap-3 sm:grid-cols-3">
                {hub.champions.mostPicked && (
                  <HighlightCard
                    label={text.champions.mostPicked}
                    champion={hub.champions.mostPicked}
                    detail={`${text.champions.picks(hub.champions.mostPicked.picks)}${
                      hub.champions.mostPicked.winrate != null
                        ? ` · ${percent(locale, fmtDec(locale, hub.champions.mostPicked.winrate))}`
                        : ""
                    }`}
                  />
                )}
                {hub.champions.mostBanned && (
                  <HighlightCard
                    label={text.champions.mostBanned}
                    champion={hub.champions.mostBanned}
                    detail={`${text.champions.bans(hub.champions.mostBanned.bans)} · ${percent(locale, fmtDec(locale, hub.champions.mostBanned.presence))}`}
                  />
                )}
                {hub.champions.bestWinrate && hub.champions.bestWinrate.winrate != null && (
                  <HighlightCard
                    label={text.champions.bestWinrate}
                    champion={hub.champions.bestWinrate}
                    detail={`${text.champions.winrate(percent(locale, fmtDec(locale, hub.champions.bestWinrate.winrate)))} (${text.champions.picks(hub.champions.bestWinrate.picks)})`}
                  />
                )}
              </div>
            )}

            <div className="max-w-4xl overflow-x-auto border border-line">
              <table className="w-full border-collapse text-left text-xs">
                <caption className="border-b border-line px-3 py-2 text-left text-muted">{text.champions.caption}</caption>
                <thead>
                  <tr className="text-muted">
                    <th scope="col" className={`${cell} w-8 font-normal`}>
                      {text.champions.rank}
                    </th>
                    <th scope="col" className={`${cell} font-normal`}>
                      {text.champions.champion}
                    </th>
                    <th scope="col" className={`${figure} font-normal`}>
                      {text.champions.colPicks}
                    </th>
                    <th scope="col" className={`${figure} font-normal`}>
                      {text.champions.colBans}
                    </th>
                    <th scope="col" className={`${figure} font-normal`}>
                      {text.champions.colPresence}
                    </th>
                    <th scope="col" className={`${figure} font-normal`}>
                      {text.champions.colWinrate}
                    </th>
                    <th scope="col" className={`${figure} font-normal`}>
                      {text.champions.colKda}
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {hub.champions.rows.map((row) => (
                    <tr key={row.champion} className="last:[&_td]:border-0">
                      <td className={`${cell} text-muted tabular-nums`}>{row.rank}</td>
                      <td className={`${cell} whitespace-nowrap`}>
                        <span className="inline-flex items-center gap-2">
                          {row.icon && <EntityIcon src={row.icon} size={20} />}
                          <span className="font-semibold" translate="no">
                            {row.champion}
                          </span>
                        </span>
                      </td>
                      <td className={figure}>{fmtInt(locale, row.picks)}</td>
                      <td className={figure}>{fmtInt(locale, row.bans)}</td>
                      <td className={`${figure} font-semibold`}>{percent(locale, fmtDec(locale, row.presence, 1, 1))}</td>
                      <td className={figure}>{row.winrate == null ? NO_DATA[locale] : percent(locale, fmtDec(locale, row.winrate, 1, 1))}</td>
                      <td className={`${figure} text-muted`}>{row.kda == null ? NO_DATA[locale] : fmtDec(locale, row.kda, 2, 2)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        )}

        {hub.records.rows.length > 0 && (
          <section aria-labelledby={text.sections.records.id} className="mt-12 space-y-4">
            <h2 id={text.sections.records.id} className="scroll-mt-6 text-xs tracking-widest text-muted uppercase">
              ── {text.sections.records.label}
            </h2>
            {hub.records.summary[locale] && (
              <p className="max-w-[75ch] text-pretty">{prose(locale, hub.records.summary[locale])}</p>
            )}

            <div className="max-w-5xl overflow-x-auto border border-line">
              <table className="w-full border-collapse text-left text-xs">
                <caption className="border-b border-line px-3 py-2 text-left text-muted">{text.records.caption}</caption>
                <thead>
                  <tr className="text-muted">
                    <th scope="col" className={`${cell} w-8 font-normal`}>
                      {text.records.rank}
                    </th>
                    <th scope="col" className={`${cell} font-normal`}>
                      {text.records.player}
                    </th>
                    <th scope="col" className={`${cell} font-normal`}>
                      {text.records.champion}
                    </th>
                    <th scope="col" className={`${cell} font-normal`}>
                      {text.records.match}
                    </th>
                    <th scope="col" className={`${cell} font-normal`}>
                      {text.records.event}
                    </th>
                    <th scope="col" className={`${figure} font-normal`}>
                      {text.records.kills}
                    </th>
                    <th scope="col" className={`${figure} font-normal`}>
                      {text.records.kda}
                    </th>
                    <th scope="col" className={`${figure} font-normal`}>
                      {text.records.duration}
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {hub.records.rows.map((row) => (
                    <tr key={`${row.rank}-${row.player}-${row.event}-${row.kda}`} className="last:[&_td]:border-0">
                      <td className={`${cell} text-muted tabular-nums`}>{row.rank}</td>
                      <td className={`${cell} font-semibold whitespace-nowrap`} translate="no">
                        {row.player}
                      </td>
                      <td className={`${cell} whitespace-nowrap`}>
                        <span className="inline-flex items-center gap-2">
                          {row.icon && <EntityIcon src={row.icon} size={20} />}
                          <span translate="no">{row.champion ?? NO_DATA[locale]}</span>
                        </span>
                      </td>
                      <td className={`${cell} whitespace-nowrap text-muted`} translate="no">
                        {row.team && row.opponent ? `${row.team} ${text.records.vs} ${row.opponent}` : (row.team ?? NO_DATA[locale])}
                      </td>
                      <td className={`${cell} whitespace-nowrap`}>{row.event}</td>
                      <td className={`${figure} font-semibold text-accent`}>{fmtInt(locale, row.kills)}</td>
                      <td className={figure}>{row.kda ?? NO_DATA[locale]}</td>
                      <td className={`${figure} text-muted`}>{row.duration ?? NO_DATA[locale]}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        )}

        {hub.hasData && (
          <section aria-labelledby={objectivesSection.id} className="mt-12 space-y-4">
            <h2 id={objectivesSection.id} className="scroll-mt-6 text-xs tracking-widest text-muted uppercase">
              ── {objectivesSection.label}
            </h2>

            <SideSplit locale={locale} hub={hub} />

            {hub.dragons && (
              <>
                <p className="max-w-[75ch] text-pretty">{prose(locale, hub.dragons.summary[locale])}</p>
                <div className="flex max-w-4xl flex-wrap gap-x-6 gap-y-1 text-xs text-muted tabular-nums">
                  <span>{text.dragons.total(fmtInt(locale, hub.dragons.total), fmtInt(locale, hub.dragons.elder))}</span>
                  {hub.dragons.soulGames > 0 && (
                    <>
                      <span>
                        {text.dragons.soulRate(
                          percent(locale, fmtDec(locale, pctOf(hub.dragons.souls, hub.dragons.soulGames))),
                          fmtInt(locale, hub.dragons.souls),
                          fmtInt(locale, hub.dragons.soulGames),
                        )}
                      </span>
                      {hub.dragons.souls > 0 && (
                        <span className="text-foreground">
                          {text.dragons.soulWin(percent(locale, fmtDec(locale, pctOf(hub.dragons.soulWins, hub.dragons.souls))))}
                        </span>
                      )}
                    </>
                  )}
                </div>

                <div className="max-w-4xl overflow-x-auto border border-line">
                  <table className="w-full border-collapse text-left text-xs">
                    <caption className="border-b border-line px-3 py-2 text-left text-muted">{text.dragons.caption}</caption>
                    <thead>
                      <tr className="text-muted">
                        <th scope="col" className={`${cell} font-normal`}>
                          {text.dragons.dragon}
                        </th>
                        <th scope="col" className={`${figure} font-normal`}>
                          {text.dragons.taken}
                        </th>
                        <th scope="col" className={`${figure} font-normal`}>
                          {text.dragons.share}
                        </th>
                        <th scope="col" className={`${figure} font-normal`}>
                          {text.dragons.souls}
                        </th>
                        <th scope="col" className={`${figure} font-normal`}>
                          {text.dragons.soulWins}
                        </th>
                        <th scope="col" className={`${figure} font-normal`}>
                          {text.dragons.soulWinrate}
                        </th>
                      </tr>
                    </thead>
                    <tbody>
                      {hub.dragons.rows.map((row) => (
                        <tr key={row.kind} className="last:[&_td]:border-0">
                          <td className={`${cell} whitespace-nowrap`}>
                            <span className="inline-flex items-center gap-2">
                              {row.icon && <EntityIcon src={row.icon} size={20} />}
                              <span>{row.label[locale]}</span>
                            </span>
                          </td>
                          <td className={figure}>{fmtInt(locale, row.taken)}</td>
                          <td className={`${figure} text-muted`}>{percent(locale, fmtDec(locale, row.share))}</td>
                          <td className={figure}>{row.souls == null ? "—" : fmtInt(locale, row.souls)}</td>
                          <td className={figure}>{row.soulWins == null ? "—" : fmtInt(locale, row.soulWins)}</td>
                          <td className={`${figure} ${row.soulWinrate != null ? "font-semibold" : "text-muted"}`}>
                            {row.soulWinrate == null ? "—" : percent(locale, fmtDec(locale, row.soulWinrate, 0))}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </>
            )}

            <p className="text-xs">
              <Link className={`tap ${TEXT_LINK}`} href={PATHS.study[locale]}>
                {text.studyLink}
              </Link>
            </p>
          </section>
        )}

        <section aria-labelledby={text.sections.ask.id} className="mt-12 space-y-3">
          <h2 id={text.sections.ask.id} className="scroll-mt-6 text-xs tracking-widest text-muted uppercase">
            ── {text.sections.ask.label}
          </h2>
          <p className="max-w-[75ch] text-xs text-muted">{text.ask.intro}</p>
          <ul className="flex max-w-4xl flex-wrap gap-2 text-xs">
            {hub.questions[locale].map((question) => (
              <li key={question}>
                <a
                  href={questionPath(PATHS.home[locale], question)}
                  rel="nofollow"
                  className="press inline-flex min-h-11 items-center border border-dashed border-line px-3 py-1.5 text-left text-foreground hover:border-accent hover:text-accent sm:pointer-fine:min-h-8"
                >
                  {question}
                </a>
              </li>
            ))}
          </ul>
        </section>

        <section aria-labelledby={text.sections.sources.id} className="mt-12 space-y-3">
          <h2 id={text.sections.sources.id} className="scroll-mt-6 text-xs tracking-widest text-muted uppercase">
            ── {text.sections.sources.label}
          </h2>
          <p className="max-w-[75ch] text-xs text-muted">
            {text.sources.notice}{" "}
            <a className={TEXT_LINK} href={CC_BY_SA_URL} target="_blank" rel="noreferrer license">
              CC BY-SA 3.0
            </a>
            .
          </p>
          <ul className="max-w-[90ch] text-xs leading-6 text-muted">
            {hub.sources.map((source, i) => (
              <li key={source.url} className="inline">
                <a
                  href={source.url}
                  target="_blank"
                  rel="noreferrer"
                  className="decoration-line underline-offset-2 hover:text-accent hover:underline"
                >
                  {source.url.includes("PostgameJsonMetadata") ? text.sources.riotData : source.label}
                </a>
                {i < hub.sources.length - 1 && <span aria-hidden> · </span>}
              </li>
            ))}
          </ul>

          <div className="pt-6">
            <h3 className="text-xs text-muted">{text.sources.others}</h3>
            <ul className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs">
              {COMPETITIONS.flatMap((other) =>
                other.slug === spec.slug
                  ? []
                  : [
                      <li key={other.slug}>
                        <Link className={`tap ${TEXT_LINK}`} href={competitionPath(locale, other.slug)}>
                          {other.short}
                        </Link>
                      </li>,
                    ],
              )}
            </ul>
          </div>
        </section>
      </main>
      <SiteFooter locale={locale} />
    </div>
  );
}
