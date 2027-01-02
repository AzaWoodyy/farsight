import Link from "next/link";
import type { ReactNode } from "react";
import { DRAGON_LABELS } from "@/lib/domain/dragons";
import { englishIn, frenchIn, LEAGUES } from "@/lib/domain/leagues";
import { YEAR_MIN } from "@/lib/domain/years";
import { numberFormat, percent } from "@/lib/locale";
import { type ContentSection, Ext } from "../content-page";
import { competitionForLeague, competitionPath } from "../competitions/catalog";
import { type Locale, PATHS } from "../i18n/locales";
import { questionPath } from "../question-link";
import { CC_BY_SA_URL, TEXT_LINK } from "../site-footer";
import type { EraKey, FirstObjectiveKey, GoldBucketKey, SoulKind, StudyData } from "./data";

const LEAGUEPEDIA_URL = "https://lol.fandom.com";
const LEAGUE_COUNT = LEAGUES.length;

export const STUDY_PUBLISHED = "2027-01-01";

export const STUDY: Record<Locale, { title: string; metaTitle: string; description: string; trail: string; toc: string }> = {
  fr: {
    title: "Côté bleu, dragons et or à 15 minutes : les taux de victoire en LoL pro",
    metaTitle: "Côté bleu, dragons et or à 15 min en LoL pro",
    description:
      "Taux de victoire mesurés sur les parties pros LoL de Farsight : côté bleu/rouge, âmes du dragon, ancestral, or à 15 min et premiers objectifs.",
    trail: "étude",
    toc: "Sommaire",
  },
  en: {
    title: "Blue side, dragons and gold at 15 minutes: win rates in pro LoL",
    metaTitle: "Blue side, dragons and gold at 15 min in pro LoL",
    description:
      "Measured win rates across pro LoL games in Farsight: blue vs red side, dragon souls, Elder Dragon, gold leads at 15 min and first objectives.",
    trail: "study",
    toc: "Contents",
  },
};

const TAG: Record<Locale, string> = { fr: "fr-FR", en: "en-GB" };

const int = (locale: Locale, value: number) => numberFormat(locale, 0).format(value);

const share = (part: number, total: number) => (total > 0 ? (100 * part) / total : 0);

const pct = (locale: Locale, part: number, total: number) => percent(locale, numberFormat(locale, 1, 1).format(share(part, total)));

const day = (locale: Locale, iso: string) =>
  new Intl.DateTimeFormat(TAG[locale], { dateStyle: "long", timeZone: "UTC" }).format(new Date(iso));

const CHIP =
  "press inline-flex min-h-11 items-center border border-dashed border-line px-3 text-left text-xs text-muted hover:border-accent hover:text-accent sm:pointer-fine:min-h-8";

function In({ href, children }: { href: string; children: ReactNode }) {
  return (
    <Link className={TEXT_LINK} href={href}>
      {children}
    </Link>
  );
}

function ExploreLinks({ locale, label, questions }: { locale: Locale; label: string; questions: readonly string[] }) {
  return (
    <div className="pt-2">
      <p className="text-xs text-muted">{label}</p>
      <div className="mt-2 flex flex-wrap gap-2">
        {questions.map((question) => (
          <a key={question} href={questionPath(PATHS.home[locale], question)} rel="nofollow" className={CHIP}>
            {question}
          </a>
        ))}
      </div>
    </div>
  );
}

function SideBar({ blueShare, hasGames = true }: { blueShare: number; hasGames?: boolean }) {
  const blue = hasGames ? Math.max(0, Math.min(100, blueShare)) : 0;
  const red = hasGames ? 100 - blue : 0;

  return (
    <div aria-hidden="true" className="flex h-2 w-24 overflow-hidden bg-line/40 sm:w-28">
      <div className="h-full bg-blue" style={{ width: `${blue.toFixed(1)}%` }} />
      <div className="h-full bg-red" style={{ width: `${red.toFixed(1)}%` }} />
    </div>
  );
}

function RateBar({ value }: { value: number }) {
  const clamped = Math.max(0, Math.min(100, value));

  return (
    <div aria-hidden="true" className="h-2 w-20 bg-line/40 sm:w-28">
      <div className="h-full bg-accent" style={{ width: `${clamped.toFixed(1)}%` }} />
    </div>
  );
}

function MissingNotice({ locale }: { locale: Locale }) {
  return (
    <p className="border border-dashed border-line px-4 py-3 text-xs text-muted">
      {locale === "fr"
        ? "Les chiffres de cette page sont calculés à chaque mise en ligne du site, pas chaque jour, sur la base Postgres de Farsight. Ce build a tourné sans base connectée, donc les tableaux agrégés sont masqués ici. La méthode et les liens vers l'agent restent disponibles."
        : "The figures on this page are computed each time the site is deployed, not daily, from Farsight's Postgres database. This build ran without a database connection, so the aggregated tables are hidden here. The methodology and links into the agent remain available."}
    </p>
  );
}

function SummaryStrip({ locale, data }: { locale: Locale; data: StudyData }) {
  const blueRate = pct(locale, data.side.overall.blueWins, data.side.overall.games);
  const redRate = pct(locale, data.side.overall.redWins, data.side.overall.games);
  const soulRate = pct(locale, data.dragons.soulWins, data.dragons.soulGames);
  const riotRate = pct(locale, data.totalIngameGames, data.totalGames);
  const span = data.yearMin && data.yearMax ? `${data.yearMin}–${data.yearMax}` : `${YEAR_MIN}+`;

  const tiles =
    locale === "fr"
      ? [
          { label: "Parties compétitives", value: int(locale, data.totalGames), sub: `${LEAGUE_COUNT} ligues · ${span}`, tone: "" },
          { label: "Avec fichiers Riot", value: int(locale, data.totalIngameGames), sub: `${riotRate} du total`, tone: "" },
          { label: "Victoires côté bleu", value: blueRate, sub: `contre ${redRate} côté rouge`, tone: "text-blue" },
          { label: "Victoires avec âme", value: soulRate, sub: `sur ${int(locale, data.dragons.soulGames)} âmes`, tone: "text-accent" },
        ]
      : [
          { label: "Competitive games", value: int(locale, data.totalGames), sub: `${LEAGUE_COUNT} leagues · ${span}`, tone: "" },
          { label: "With Riot game files", value: int(locale, data.totalIngameGames), sub: `${riotRate} of total`, tone: "" },
          { label: "Blue side win rate", value: blueRate, sub: `vs ${redRate} red side`, tone: "text-blue" },
          { label: "Dragon soul win rate", value: soulRate, sub: `across ${int(locale, data.dragons.soulGames)} souls`, tone: "text-accent" },
        ];

  return (
    <div className="overflow-hidden border border-line">
      <dl className="-mr-px -mb-px grid grid-cols-2 text-xs sm:grid-cols-4">
        {tiles.map((tile) => (
          <div key={tile.label} className="border-r border-b border-dashed border-line px-3 py-3">
            <dt className="text-[11px] text-muted">{tile.label}</dt>
            <dd className={`mt-1 text-lg font-semibold tabular-nums sm:text-xl ${tile.tone}`}>{tile.value}</dd>
            <dd className="mt-0.5 text-[11px] text-muted tabular-nums">{tile.sub}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}

const SOUL_NAMES: Record<Locale, Record<SoulKind, string>> = {
  fr: {
    infernal: `Âme ${DRAGON_LABELS.infernal}e`,
    ocean: `Âme ${DRAGON_LABELS.ocean}`,
    mountain: `Âme ${DRAGON_LABELS.mountain}`,
    cloud: `Âme ${DRAGON_LABELS.cloud}`,
    hextech: `Âme ${DRAGON_LABELS.hextech}`,
    chemtech: `Âme ${DRAGON_LABELS.chemtech}`,
  },
  en: {
    infernal: "Infernal Soul",
    ocean: "Ocean Soul",
    mountain: "Mountain Soul",
    cloud: "Cloud Soul",
    hextech: "Hextech Soul",
    chemtech: "Chemtech Soul",
  },
};

const OBJECTIVE_NAMES: Record<Locale, Record<FirstObjectiveKey, string>> = {
  fr: {
    first_blood: "First blood",
    first_dragon: "Premier dragon",
    first_herald: "Premier héraut",
    first_tower: "Première tourelle",
    first_baron: "Premier baron Nashor",
  },
  en: {
    first_blood: "First Blood",
    first_dragon: "First Dragon",
    first_herald: "First Herald",
    first_tower: "First Tower",
    first_baron: "First Baron Nashor",
  },
};

const GOLD_BUCKET_LABELS: Record<Locale, Record<GoldBucketKey, string>> = {
  fr: {
    "1_999": "+1 à +999",
    "1000_1999": "+1 000 à +1 999",
    "2000_2999": "+2 000 à +2 999",
    "3000_3999": "+3 000 à +3 999",
    "4000_4999": "+4 000 à +4 999",
    "5000_plus": "+5 000 et plus",
  },
  en: {
    "1_999": "+1 to +999",
    "1000_1999": "+1,000 to +1,999",
    "2000_2999": "+2,000 to +2,999",
    "3000_3999": "+3,000 to +3,999",
    "4000_4999": "+4,000 to +4,999",
    "5000_plus": "+5,000+",
  },
};

const ERA_LABELS: Record<Locale, Record<EraKey, { period: string; note: string }>> = {
  fr: {
    "2011_2013": { period: "2011–2013", note: "Aucun fichier Riot sur Leaguepedia." },
    "2014_2015": { period: "2014–2015", note: "Fichiers Riot partiels, avant les dragons élémentaires du patch 6.9." },
    "2016_2019": { period: "2016–2019", note: "Dragons élémentaires dès 2016, sans âme jusqu'au patch 9.23." },
    "2020_plus": { period: "2020 et après", note: "Chronologies complètes avec âmes du dragon, hors LPL." },
  },
  en: {
    "2011_2013": { period: "2011–2013", note: "No Riot game files hosted on Leaguepedia." },
    "2014_2015": { period: "2014–2015", note: "Partial Riot game files, before elemental dragons in patch 6.9." },
    "2016_2019": { period: "2016–2019", note: "Elemental dragons from 2016, no dragon souls until patch 9.23." },
    "2020_plus": { period: "2020 onward", note: "Full timelines with dragon souls, outside the LPL." },
  },
};

function SideTable({ locale, data }: { locale: Locale; data: StudyData }) {
  const cell = "border-b border-dashed border-line px-3 py-2 align-middle";
  const num = `${cell} text-right whitespace-nowrap tabular-nums`;
  const overallBlue = share(data.side.overall.blueWins, data.side.overall.games);

  const labels =
    locale === "fr"
      ? {
          caption: "Taux de victoire côté bleu contre côté rouge par compétition",
          competition: "Compétition",
          period: "Période",
          games: "Parties",
          blue: "Bleu %",
          red: "Rouge %",
          split: "Répartition",
          all: "Toutes compétitions",
        }
      : {
          caption: "Blue side vs red side win rate by competition",
          competition: "Competition",
          period: "Period",
          games: "Games",
          blue: "Blue %",
          red: "Red %",
          split: "Split",
          all: "All competitions",
        };

  return (
    <div className="overflow-x-auto border border-line">
      <table className="w-full min-w-[540px] border-collapse text-left text-xs">
        <caption className="sr-only">{labels.caption}</caption>
        <thead className="border-b border-line text-muted">
          <tr>
            <th scope="col" className="px-3 py-2 font-normal uppercase tracking-wider">
              {labels.competition}
            </th>
            <th scope="col" className="px-3 py-2 font-normal uppercase tracking-wider">
              {labels.period}
            </th>
            <th scope="col" className="px-3 py-2 text-right font-normal uppercase tracking-wider">
              {labels.games}
            </th>
            <th scope="col" className="px-3 py-2 text-right font-normal uppercase tracking-wider">
              {labels.blue}
            </th>
            <th scope="col" className="px-3 py-2 text-right font-normal uppercase tracking-wider">
              {labels.red}
            </th>
            <th scope="col" className="px-3 py-2 font-normal uppercase tracking-wider">
              {labels.split}
            </th>
          </tr>
        </thead>
        <tbody>
          {data.side.leagues.map((row) => {
            const hub = competitionForLeague(row.name);

            return (
              <tr key={row.name}>
                <th scope="row" className={`${cell} whitespace-nowrap font-normal`}>
                  <span className="font-semibold">
                    {hub ? <In href={competitionPath(locale, hub.slug)}>{row.short}</In> : row.short}
                  </span>{" "}
                  <span className="hidden text-muted sm:inline">· {row.name}</span>
                </th>
                <td className={`${cell} whitespace-nowrap text-muted tabular-nums`}>
                  {row.yearMin}–{row.yearMax}
                </td>
                <td className={num}>{int(locale, row.games)}</td>
                <td className={`${num} font-semibold text-blue`}>{pct(locale, row.blueWins, row.games)}</td>
                <td className={`${num} text-red`}>{pct(locale, row.redWins, row.games)}</td>
                <td className={cell}>
                  <SideBar blueShare={share(row.blueWins, row.games)} hasGames={row.games > 0} />
                </td>
              </tr>
            );
          })}
        </tbody>
        <tfoot className="border-t border-line font-semibold">
          <tr>
            <th scope="row" className="px-3 py-2">
              {labels.all}
            </th>
            <td className="px-3 py-2 whitespace-nowrap font-normal text-muted tabular-nums">
              {data.yearMin && data.yearMax ? `${data.yearMin}–${data.yearMax}` : ""}
            </td>
            <td className="px-3 py-2 text-right whitespace-nowrap tabular-nums">{int(locale, data.side.overall.games)}</td>
            <td className="px-3 py-2 text-right whitespace-nowrap text-blue tabular-nums">
              {pct(locale, data.side.overall.blueWins, data.side.overall.games)}
            </td>
            <td className="px-3 py-2 text-right whitespace-nowrap text-red tabular-nums">
              {pct(locale, data.side.overall.redWins, data.side.overall.games)}
            </td>
            <td className="px-3 py-2">
              <SideBar blueShare={overallBlue} hasGames={data.side.overall.games > 0} />
            </td>
          </tr>
        </tfoot>
      </table>
    </div>
  );
}

function DragonSoulTable({ locale, data }: { locale: Locale; data: StudyData }) {
  const cell = "border-b border-dashed border-line px-3 py-2 align-middle";
  const num = `${cell} text-right whitespace-nowrap tabular-nums`;

  const labels =
    locale === "fr"
      ? {
          caption: "Taux de victoire par âme du dragon et dragon ancestral",
          objective: "Âme / dragon",
          games: "Parties",
          wins: "Victoires",
          winrate: "% victoires",
          bar: "Taux",
          allSouls: "Toutes âmes confondues",
          elder: "Premier dragon ancestral",
        }
      : {
          caption: "Win rate by dragon soul element and Elder Dragon",
          objective: "Soul / dragon",
          games: "Games",
          wins: "Wins",
          winrate: "Win %",
          bar: "Rate",
          allSouls: "All dragon souls",
          elder: "First Elder Dragon",
        };

  return (
    <div className="overflow-x-auto border border-line">
      <table className="w-full min-w-[480px] border-collapse text-left text-xs">
        <caption className="sr-only">{labels.caption}</caption>
        <thead className="border-b border-line text-muted">
          <tr>
            <th scope="col" className="px-3 py-2 font-normal uppercase tracking-wider">
              {labels.objective}
            </th>
            <th scope="col" className="px-3 py-2 text-right font-normal uppercase tracking-wider">
              {labels.games}
            </th>
            <th scope="col" className="px-3 py-2 text-right font-normal uppercase tracking-wider">
              {labels.wins}
            </th>
            <th scope="col" className="px-3 py-2 text-right font-normal uppercase tracking-wider">
              {labels.winrate}
            </th>
            <th scope="col" className="px-3 py-2 font-normal uppercase tracking-wider">
              {labels.bar}
            </th>
          </tr>
        </thead>
        <tbody>
          {data.dragons.souls.map((row) => (
            <tr key={row.kind}>
              <th scope="row" className={`${cell} whitespace-nowrap font-normal`}>
                {SOUL_NAMES[locale][row.kind]}
              </th>
              <td className={num}>{int(locale, row.games)}</td>
              <td className={`${num} text-muted`}>{int(locale, row.wins)}</td>
              <td className={`${num} font-semibold text-accent`}>{pct(locale, row.wins, row.games)}</td>
              <td className={cell}>
                <RateBar value={share(row.wins, row.games)} />
              </td>
            </tr>
          ))}
          <tr className="border-t border-line font-semibold">
            <th scope="row" className={`${cell} whitespace-nowrap`}>
              {labels.allSouls}
            </th>
            <td className={num}>{int(locale, data.dragons.soulGames)}</td>
            <td className={`${num} font-normal text-muted`}>{int(locale, data.dragons.soulWins)}</td>
            <td className={`${num} text-accent`}>{pct(locale, data.dragons.soulWins, data.dragons.soulGames)}</td>
            <td className={cell}>
              <RateBar value={share(data.dragons.soulWins, data.dragons.soulGames)} />
            </td>
          </tr>
          <tr className="last:[&>*]:border-b-0">
            <th scope="row" className={`${cell} whitespace-nowrap font-semibold`}>
              {labels.elder}
            </th>
            <td className={num}>{int(locale, data.dragons.elder.games)}</td>
            <td className={`${num} text-muted`}>{int(locale, data.dragons.elder.firstWins)}</td>
            <td className={`${num} font-semibold text-accent`}>
              {pct(locale, data.dragons.elder.firstWins, data.dragons.elder.games)}
            </td>
            <td className={cell}>
              <RateBar value={share(data.dragons.elder.firstWins, data.dragons.elder.games)} />
            </td>
          </tr>
        </tbody>
      </table>
    </div>
  );
}

function GoldAt15Table({ locale, data }: { locale: Locale; data: StudyData }) {
  const cell = "border-b border-dashed border-line px-3 py-2 align-middle";
  const num = `${cell} text-right whitespace-nowrap tabular-nums`;

  const labels =
    locale === "fr"
      ? {
          caption: "Taux de victoire selon l'avance d'or à 15 minutes",
          bucket: "Avance d'or à 15 min",
          games: "Parties",
          wins: "Victoires",
          winrate: "% victoires",
          comeback: "% remontée",
          bar: "Taux",
        }
      : {
          caption: "Game win rate by team gold lead at 15 minutes",
          bucket: "Gold lead at 15 min",
          games: "Games",
          wins: "Wins",
          winrate: "Win %",
          comeback: "Comeback %",
          bar: "Rate",
        };

  return (
    <div className="overflow-x-auto border border-line">
      <table className="w-full min-w-[520px] border-collapse text-left text-xs">
        <caption className="sr-only">{labels.caption}</caption>
        <thead className="border-b border-line text-muted">
          <tr>
            <th scope="col" className="px-3 py-2 font-normal uppercase tracking-wider">
              {labels.bucket}
            </th>
            <th scope="col" className="px-3 py-2 text-right font-normal uppercase tracking-wider">
              {labels.games}
            </th>
            <th scope="col" className="px-3 py-2 text-right font-normal uppercase tracking-wider">
              {labels.wins}
            </th>
            <th scope="col" className="px-3 py-2 text-right font-normal uppercase tracking-wider">
              {labels.winrate}
            </th>
            <th scope="col" className="px-3 py-2 text-right font-normal uppercase tracking-wider">
              {labels.comeback}
            </th>
            <th scope="col" className="px-3 py-2 font-normal uppercase tracking-wider">
              {labels.bar}
            </th>
          </tr>
        </thead>
        <tbody>
          {data.goldAt15.buckets.map((bucket) => (
            <tr key={bucket.key} className="last:[&>*]:border-b-0">
              <th scope="row" className={`${cell} whitespace-nowrap font-normal tabular-nums`}>
                {GOLD_BUCKET_LABELS[locale][bucket.key]}
              </th>
              <td className={num}>{int(locale, bucket.games)}</td>
              <td className={`${num} text-muted`}>{int(locale, bucket.wins)}</td>
              <td className={`${num} font-semibold text-accent`}>{pct(locale, bucket.wins, bucket.games)}</td>
              <td className={`${num} text-muted`}>{pct(locale, bucket.games - bucket.wins, bucket.games)}</td>
              <td className={cell}>
                <RateBar value={share(bucket.wins, bucket.games)} />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function FirstObjectivesTable({ locale, data }: { locale: Locale; data: StudyData }) {
  const cell = "border-b border-dashed border-line px-3 py-2 align-middle";
  const num = `${cell} text-right whitespace-nowrap tabular-nums`;

  const labels =
    locale === "fr"
      ? {
          caption: "Taux de victoire de l'équipe prenant chaque premier objectif",
          objective: "Premier objectif",
          games: "Parties",
          wins: "Victoires",
          winrate: "% victoires",
          bar: "Taux",
        }
      : {
          caption: "Win rate of the team that takes each first objective",
          objective: "First objective",
          games: "Games",
          wins: "Wins",
          winrate: "Win %",
          bar: "Rate",
        };

  return (
    <div className="overflow-x-auto border border-line">
      <table className="w-full min-w-[480px] border-collapse text-left text-xs">
        <caption className="sr-only">{labels.caption}</caption>
        <thead className="border-b border-line text-muted">
          <tr>
            <th scope="col" className="px-3 py-2 font-normal uppercase tracking-wider">
              {labels.objective}
            </th>
            <th scope="col" className="px-3 py-2 text-right font-normal uppercase tracking-wider">
              {labels.games}
            </th>
            <th scope="col" className="px-3 py-2 text-right font-normal uppercase tracking-wider">
              {labels.wins}
            </th>
            <th scope="col" className="px-3 py-2 text-right font-normal uppercase tracking-wider">
              {labels.winrate}
            </th>
            <th scope="col" className="px-3 py-2 font-normal uppercase tracking-wider">
              {labels.bar}
            </th>
          </tr>
        </thead>
        <tbody>
          {data.firstObjectives.map((row) => (
            <tr key={row.key} className="last:[&>*]:border-b-0">
              <th scope="row" className={`${cell} whitespace-nowrap font-normal`}>
                {OBJECTIVE_NAMES[locale][row.key]}
              </th>
              <td className={num}>{int(locale, row.games)}</td>
              <td className={`${num} text-muted`}>{int(locale, row.wins)}</td>
              <td className={`${num} font-semibold text-accent`}>{pct(locale, row.wins, row.games)}</td>
              <td className={cell}>
                <RateBar value={share(row.wins, row.games)} />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function CoverageTables({ locale, data }: { locale: Locale; data: StudyData }) {
  const cell = "border-b border-dashed border-line px-3 py-2 align-top";
  const num = `${cell} text-right whitespace-nowrap tabular-nums`;

  const labels =
    locale === "fr"
      ? {
          eraCaption: "Couverture des fichiers Riot par époque",
          era: "Époque",
          games: "Parties",
          ingame: "Avec fichiers Riot",
          rate: "Couverture",
          note: "Remarque",
          leagueCaption: "Couverture des fichiers Riot par compétition",
          competition: "Compétition",
          others: (count: number) => `${count} autres compétitions`,
          total: "Total compétitif",
        }
      : {
          eraCaption: "Riot game file coverage by era",
          era: "Era",
          games: "Games",
          ingame: "With Riot game files",
          rate: "Coverage",
          note: "Notes",
          leagueCaption: "Riot game file coverage by competition",
          competition: "Competition",
          others: (count: number) => `${count} other competitions`,
          total: "Competitive total",
        };

  return (
    <div className="space-y-4">
      <div className="overflow-x-auto border border-line">
        <table className="w-full min-w-[540px] border-collapse text-left text-xs">
          <caption className="sr-only">{labels.eraCaption}</caption>
          <thead className="border-b border-line text-muted">
            <tr>
              <th scope="col" className="px-3 py-2 font-normal uppercase tracking-wider">
                {labels.era}
              </th>
              <th scope="col" className="px-3 py-2 text-right font-normal uppercase tracking-wider">
                {labels.games}
              </th>
              <th scope="col" className="px-3 py-2 text-right font-normal uppercase tracking-wider">
                {labels.ingame}
              </th>
              <th scope="col" className="px-3 py-2 text-right font-normal uppercase tracking-wider">
                {labels.rate}
              </th>
              <th scope="col" className="px-3 py-2 font-normal uppercase tracking-wider">
                {labels.note}
              </th>
            </tr>
          </thead>
          <tbody>
            {data.coverage.eras.map((row) => (
              <tr key={row.key} className="last:[&>*]:border-b-0">
                <th scope="row" className={`${cell} whitespace-nowrap font-normal tabular-nums`}>
                  {ERA_LABELS[locale][row.key].period}
                </th>
                <td className={num}>{int(locale, row.games)}</td>
                <td className={`${num} ${row.ingame === 0 ? "text-accent" : ""}`}>{int(locale, row.ingame)}</td>
                <td className={`${num} text-muted`}>{pct(locale, row.ingame, row.games)}</td>
                <td className={`${cell} text-muted`}>{ERA_LABELS[locale][row.key].note}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="overflow-x-auto border border-line">
        <table className="w-full min-w-[460px] border-collapse text-left text-xs">
          <caption className="sr-only">{labels.leagueCaption}</caption>
          <thead className="border-b border-line text-muted">
            <tr>
              <th scope="col" className="px-3 py-2 font-normal uppercase tracking-wider">
                {labels.competition}
              </th>
              <th scope="col" className="px-3 py-2 text-right font-normal uppercase tracking-wider">
                {labels.games}
              </th>
              <th scope="col" className="px-3 py-2 text-right font-normal uppercase tracking-wider">
                {labels.ingame}
              </th>
              <th scope="col" className="px-3 py-2 text-right font-normal uppercase tracking-wider">
                {labels.rate}
              </th>
            </tr>
          </thead>
          <tbody>
            {data.coverage.majorLeagues.map((row) => {
              const hub = competitionForLeague(row.name);

              return (
                <tr key={row.name}>
                  <th scope="row" className={`${cell} font-normal`}>
                    <span className="font-semibold">
                      {hub ? <In href={competitionPath(locale, hub.slug)}>{row.short}</In> : row.short}
                    </span>{" "}
                    <span className="text-muted">· {row.name}</span>
                  </th>
                  <td className={num}>{int(locale, row.games)}</td>
                  <td className={`${num} ${row.ingame === 0 ? "font-semibold text-accent" : ""}`}>{int(locale, row.ingame)}</td>
                  <td className={`${num} ${row.ingame === 0 ? "text-accent" : "text-muted"}`}>
                    {pct(locale, row.ingame, row.games)}
                  </td>
                </tr>
              );
            })}
            {data.coverage.otherLeagues.games > 0 && (
              <tr>
                <th scope="row" className={`${cell} font-normal text-muted`}>
                  {labels.others(data.coverage.otherLeagues.count)}
                </th>
                <td className={num}>{int(locale, data.coverage.otherLeagues.games)}</td>
                <td className={num}>{int(locale, data.coverage.otherLeagues.ingame)}</td>
                <td className={`${num} text-muted`}>
                  {pct(locale, data.coverage.otherLeagues.ingame, data.coverage.otherLeagues.games)}
                </td>
              </tr>
            )}
          </tbody>
          <tfoot className="border-t border-line font-semibold">
            <tr>
              <th scope="row" className="px-3 py-2">
                {labels.total}
              </th>
              <td className="px-3 py-2 text-right whitespace-nowrap tabular-nums">{int(locale, data.totalGames)}</td>
              <td className="px-3 py-2 text-right whitespace-nowrap tabular-nums">{int(locale, data.totalIngameGames)}</td>
              <td className="px-3 py-2 text-right whitespace-nowrap text-muted tabular-nums">
                {pct(locale, data.totalIngameGames, data.totalGames)}
              </td>
            </tr>
          </tfoot>
        </table>
      </div>
    </div>
  );
}

type StudyContent = { dated: string; sections: ContentSection[] };

function sideExtremes(data: StudyData | null) {
  if (!data) return null;
  const rows = data.side.leagues.filter((row) => row.games > 0);

  if (rows.length < 2) return null;
  const sorted = [...rows].sort((a, b) => share(a.blueWins, a.games) - share(b.blueWins, b.games));
  const lowest = sorted[0];
  const highest = sorted[sorted.length - 1];

  if (share(lowest.blueWins, lowest.games) <= 50) return null;

  return { lowest, highest };
}

function soulSpread(locale: Locale, data: StudyData | null) {
  if (!data || data.dragons.souls.length < 2) return null;
  const top = data.dragons.souls[0];
  const bottom = data.dragons.souls[data.dragons.souls.length - 1];
  const diffTenths = Math.round(share(top.wins, top.games) * 10) - Math.round(share(bottom.wins, bottom.games) * 10);

  return {
    top,
    bottom,
    count: data.dragons.souls.length,
    points: numberFormat(locale, 1, 1).format(Math.abs(diffTenths) / 10),
  };
}

function objectiveByKey(data: StudyData | null, key: FirstObjectiveKey) {
  const row = data?.firstObjectives.find((item) => item.key === key);

  return row && row.games > 0 ? row : null;
}

function highestObjective(data: StudyData | null) {
  if (!data) return null;
  const populated = data.firstObjectives.filter((row) => row.games > 0);

  if (populated.length === 0) return null;

  return [...populated].sort((a, b) => share(b.wins, b.games) - share(a.wins, a.games))[0];
}

function goldBucketsSummary(data: StudyData | null) {
  if (!data || data.goldAt15.games === 0) return null;
  const b1 = data.goldAt15.buckets.find((b) => b.key === "1_999");
  const b3 = data.goldAt15.buckets.find((b) => b.key === "3000_3999");
  const b5 = data.goldAt15.buckets.find((b) => b.key === "5000_plus");

  if (!b1 || !b3 || !b5 || b1.games === 0 || b3.games === 0 || b5.games === 0) return null;

  return { b1, b3, b5 };
}

function fr(rawData: StudyData | null): StudyContent {
  const data = rawData && rawData.totalGames > 0 ? rawData : null;
  const released = data?.releaseDay ? day("fr", data.releaseDay) : null;
  const extremes = sideExtremes(data);
  const spread = soulSpread("fr", data);
  const gold = goldBucketsSummary(data);
  const firstBlood = objectiveByKey(data, "first_blood");
  const firstDragon = objectiveByKey(data, "first_dragon");
  const firstTower = objectiveByKey(data, "first_tower");
  const firstBaron = objectiveByKey(data, "first_baron");
  const topObjective = highestObjective(data);
  const era2014 = data?.coverage.eras.find((row) => row.key === "2014_2015") ?? null;
  const tied = data?.goldAt15.tiedGames ?? 0;

  const tieSentence =
    tied === 1
      ? " La seule égalité exacte à 0 d'or ne figure pas dans les tranches."
      : tied > 1
        ? ` Les ${int("fr", tied)} égalités exactes à 0 d'or ne figurent pas dans les tranches.`
        : "";

  const yearRange = data?.yearMin && data?.yearMax ? ` entre ${data.yearMin} et ${data.yearMax}` : "";

  return {
    dated:
      data && released
        ? `Données du ${released}. ${int("fr", data.totalGames)} parties compétitives, dont ${int("fr", data.totalIngameGames)} avec fichiers Riot.`
        : "Chiffres calculés à chaque mise en ligne sur la base de Farsight.",
    sections: [
      {
        id: "methode",
        label: "Périmètre et méthode",
        body: (
          <>
            {data ? <SummaryStrip locale="fr" data={data} /> : <MissingNotice locale="fr" />}
            <p>
              Chaque chiffre de cette page est calculé à chaque mise en ligne du site, pas chaque jour, sur la base
              Postgres de Farsight, dérivée de <Ext href={LEAGUEPEDIA_URL}>Leaguepedia</Ext> sous licence{" "}
              <Ext href={CC_BY_SA_URL} rel="noreferrer license">
                CC BY-SA 3.0
              </Ext>{" "}
              et des fichiers Riot hébergés sur le wiki. Aucun chiffre n&apos;est estimé ou échantillonné.
            </p>
            <p>
              Les requêtes couvrent les phases officielles des {LEAGUE_COUNT} compétitions du périmètre : saison
              régulière, playoffs, play-in et tournoi principal.
              {data && data.qualifierGames > 0
                ? ` Les ${int("fr", data.qualifierGames)} parties de qualification, de promotion, de relégation et de placement sont écartées des ${int("fr", data.allDbGames)} parties de la base, comme dans les réponses de l'agent.`
                : ""}
              {" "}Quand une donnée manque sur une partie ou sur un patch, elle reste absente du calcul et ne compte jamais
              comme zéro.
            </p>
            <p>
              Pour le détail des requêtes et la couverture des {LEAGUE_COUNT} ligues, voir{" "}
              <In href={PATHS.how.fr}>Comment Farsight fonctionne</In>. Pour situer Farsight face aux autres sites de
              stats, voir le <In href={PATHS.compare.fr}>comparatif des outils</In>.
            </p>
          </>
        ),
      },
      {
        id: "cotes",
        label: "Côté bleu contre côté rouge",
        body: (
          <>
            {data && data.side.overall.games > 0 ? (
              <>
                <p>
                  Sur {int("fr", data.side.overall.games)} parties compétitives décidées{yearRange}, le côté bleu gagne{" "}
                  <strong className="text-blue">{pct("fr", data.side.overall.blueWins, data.side.overall.games)}</strong>{" "}
                  des parties contre{" "}
                  <strong className="text-red">{pct("fr", data.side.overall.redWins, data.side.overall.games)}</strong>{" "}
                  pour le côté rouge.
                  {extremes
                    ? ` Le côté bleu gagne plus souvent dans les compétitions du tableau, de ${pct("fr", extremes.lowest.blueWins, extremes.lowest.games)} ${frenchIn(extremes.lowest.short)} à ${pct("fr", extremes.highest.blueWins, extremes.highest.games)} ${frenchIn(extremes.highest.short)}.`
                    : ""}
                </p>
                <SideTable locale="fr" data={data} />
              </>
            ) : (
              <MissingNotice locale="fr" />
            )}
            <p className="text-xs text-muted">
              Les vainqueurs viennent des feuilles de match Leaguepedia, LPL comprise. Chaque ligne compte la ligue sous
              son nom actuel (LCK depuis 2016, LEC et LCS depuis 2019 ; pour les LCS, la saison 2025 s&apos;est jouée
              sous le nom LTA North et ne compte que dans le total global). Les fiches compétitions liées regroupent les
              noms historiques (OGN Champions, EU LCS, NA LCS), ce qui explique de légers écarts sur les taux côté bleu.
            </p>
            <ExploreLinks
              locale="fr"
              label="Explorer dans Farsight :"
              questions={[
                "Équipes au meilleur winrate côté bleu en LEC 2025",
                "Équipes au meilleur winrate côté bleu aux Worlds 2025",
              ]}
            />
          </>
        ),
      },
      {
        id: "dragons",
        label: "Âmes du dragon et dragon ancestral",
        body: (
          <>
            {data && data.dragons.soulEligibleGames > 0 ? (
              <>
                <p>
                  Depuis l&apos;arrivée des âmes du dragon au patch 9.23, une équipe obtient l&apos;âme dans{" "}
                  <strong>{pct("fr", data.dragons.soulGames, data.dragons.soulEligibleGames)}</strong> des{" "}
                  {int("fr", data.dragons.soulEligibleGames)} parties avec chronologie.
                  {data.dragons.soulGames > 0 ? (
                    <>
                      {" "}Cette équipe remporte la partie{" "}
                      <strong className="text-accent">
                        {pct("fr", data.dragons.soulWins, data.dragons.soulGames)}
                      </strong>{" "}
                      du temps.
                    </>
                  ) : null}
                  {spread
                    ? ` Les ${spread.count === 6 ? "six" : int("fr", spread.count)} éléments s'échelonnent sur ${spread.points} points, de ${pct("fr", spread.bottom.wins, spread.bottom.games)} pour l'${SOUL_NAMES.fr[spread.bottom.kind].toLowerCase()} à ${pct("fr", spread.top.wins, spread.top.games)} pour l'${SOUL_NAMES.fr[spread.top.kind].toLowerCase()}.`
                    : ""}
                </p>
                <DragonSoulTable locale="fr" data={data} />
                {data.dragons.elder.timelineGames > 0 && data.dragons.elder.games > 0 ? (
                  <p>
                    Le dragon ancestral est tué dans {int("fr", data.dragons.elder.games)} des{" "}
                    {int("fr", data.dragons.elder.timelineGames)} parties avec chronologie depuis le patch 6.9, soit{" "}
                    {pct("fr", data.dragons.elder.games, data.dragons.elder.timelineGames)}. L&apos;équipe qui prend le
                    premier dragon ancestral gagne{" "}
                    <strong className="text-accent">
                      {pct("fr", data.dragons.elder.firstWins, data.dragons.elder.games)}
                    </strong>{" "}
                    de ces parties. Les deux équipes en prennent au moins un dans{" "}
                    {int("fr", data.dragons.elder.bothSidesGames)} parties.
                    {data.dragons.elder.soleSideGames > 0 ? (
                      <>
                        {" "}Quand une seule équipe décroche un dragon ancestral, sur{" "}
                        {int("fr", data.dragons.elder.soleSideGames)} parties, elle gagne{" "}
                        <strong>
                          {pct("fr", data.dragons.elder.soleSideWins, data.dragons.elder.soleSideGames)}
                        </strong>{" "}
                        du temps.
                      </>
                    ) : null}
                  </p>
                ) : null}
              </>
            ) : (
              <MissingNotice locale="fr" />
            )}
            <p className="text-xs text-muted">
              L&apos;âme revient à la première équipe à quatre dragons élémentaires depuis le patch 9.23, d&apos;après
              l&apos;évènement de chronologie ou le décompte des dragons. Les parties où l&apos;âme est attribuée sans
              élément connu restent dans « Toutes âmes confondues » et sortent du détail par élément. Un écart d&apos;un
              point ou moins entre éléments voisins peut relever du bruit d&apos;échantillonnage : cet ordre ne classe
              pas la force des âmes. Les âmes hextech et chemtech ont aussi été ajoutées plus tard que les quatre
              premières, donc sur des périodes différentes. Ces taux ne prouvent pas une cause : décrocher une âme ou un
              dragon ancestral reflète souvent une avance déjà prise.
            </p>
            <ExploreLinks
              locale="fr"
              label="Explorer dans Farsight :"
              questions={[
                "Quelles âmes ont été prises aux Worlds 2025",
                "Équipes qui prennent le plus souvent l'âme du dragon aux Worlds",
              ]}
            />
          </>
        ),
      },
      {
        id: "or-15",
        label: "Avance d'or à 15 minutes",
        body: (
          <>
            {data && data.goldAt15.games > 0 ? (
              <>
                <p>
                  {gold
                    ? `Sur ${int("fr", data.goldAt15.games)} parties atteignant 15 minutes avec une chronologie, le taux de victoire passe de ${pct("fr", gold.b1.wins, gold.b1.games)} sous les +1 000 d'or à ${pct("fr", gold.b3.wins, gold.b3.games)} entre +3 000 et +3 999 d'or, puis atteint ${pct("fr", gold.b5.wins, gold.b5.games)} à partir de +5 000 d'or. Seules ${pct("fr", gold.b5.games - gold.b5.wins, gold.b5.games)} des équipes menées d'au moins 5 000 d'or à 15 minutes remontent.`
                    : `Sur ${int("fr", data.goldAt15.games)} parties atteignant 15 minutes avec une chronologie, le tableau classe le taux de victoire par tranche d'avance d'or.`}
                </p>
                <GoldAt15Table locale="fr" data={data} />
              </>
            ) : (
              <MissingNotice locale="fr" />
            )}
            <p className="text-xs text-muted">
              Une partie compte si elle dure au moins 15 minutes et si sa chronologie donne l&apos;or à 15:00, à 30
              secondes près. Chaque partie compte une fois, du côté de l&apos;équipe en tête.{tieSentence} Ces taux ne
              prouvent pas une cause. L&apos;équipe la plus forte peut à la fois prendre l&apos;avance et gagner la
              partie.
            </p>
            <ExploreLinks
              locale="fr"
              label="Explorer dans Farsight :"
              questions={[
                "Meilleur écart d'or à 15 min en LCK 2025",
                "Équipes au meilleur écart d'or à 15 min aux Worlds 2025",
              ]}
            />
          </>
        ),
      },
      {
        id: "objectifs",
        label: "Premiers objectifs",
        body: (
          <>
            {data && topObjective ? (
              <>
                <p>
                  {firstDragon && firstBlood && firstTower && firstBaron
                    ? `L'équipe qui prend le premier dragon gagne ${pct("fr", firstDragon.wins, firstDragon.games)} des parties, et celle qui prend le first blood ${pct("fr", firstBlood.wins, firstBlood.games)}. Ce taux est de ${pct("fr", firstTower.wins, firstTower.games)} pour la première tourelle et de ${pct("fr", firstBaron.wins, firstBaron.games)} pour le premier baron Nashor${topObjective.key === "first_baron" ? ", le plus élevé du tableau" : ""}.`
                    : "Chaque premier objectif donne un taux de victoire différent entre le début et la fin de partie."}
                </p>
                <FirstObjectivesTable locale="fr" data={data} />
              </>
            ) : (
              <MissingNotice locale="fr" />
            )}
            <p className="text-xs text-muted">
              Les taux viennent des indicateurs de fin de partie des fichiers Riot. Chaque ligne ne compte que les parties
              où l&apos;objectif existait et a été pris. Le héraut débute au patch 5.22, et une partie finie sans baron
              sort du dénominateur du premier baron. Ces taux ne prouvent pas une cause. L&apos;équipe la plus forte peut
              à la fois prendre l&apos;objectif et gagner la partie.
            </p>
            <ExploreLinks
              locale="fr"
              label="Explorer dans Farsight :"
              questions={[
                "Qui prend le plus souvent le premier dragon au MSI 2023 ?",
                "Équipes qui prennent le plus souvent la première tourelle aux Worlds 2025",
              ]}
            />
          </>
        ),
      },
      {
        id: "couverture",
        label: "Couverture des fichiers Riot et limites",
        body: (
          <>
            {data ? (
              <>
                <p>
                  Les résultats et les drafts couvrent les {int("fr", data.totalGames)} parties compétitives. Les stats en
                  partie, comme l&apos;or à 15 minutes, les dragons élémentaires, les âmes et les premiers objectifs,
                  viennent uniquement des <strong>{int("fr", data.totalIngameGames)} fichiers Riot</strong> hébergés par
                  Leaguepedia. Deux manques expliquent presque toutes les parties sans fichier Riot.
                </p>
                <ul className="list-disc space-y-2 pl-5 marker:text-muted">
                  <li>
                    <strong>Aucun fichier Riot sur les {int("fr", data.coverage.lplGames)} parties de LPL.</strong>{" "}
                    Leaguepedia n&apos;en héberge pas pour la ligue chinoise, et Farsight n&apos;importe ni Oracle&apos;s
                    Elixir ni les flux en direct. La LPL entre dans les stats côté bleu et côté rouge, jamais dans les
                    sections en partie.
                  </li>
                  <li>
                    <strong>
                      Couverture partielle avant 2016, avec {int("fr", data.coverage.pre2016.ingame)} fichiers Riot sur{" "}
                      {int("fr", data.coverage.pre2016.games)} parties.
                    </strong>{" "}
                    Leaguepedia n&apos;héberge aucun fichier Riot pour 2011 à 2013.
                    {era2014 && era2014.games > 0
                      ? ` En 2014 et 2015, les fichiers Riot couvrent ${pct("fr", era2014.ingame, era2014.games)} des parties, soit ${int("fr", era2014.ingame)} sur ${int("fr", era2014.games)}, avant l'arrivée des dragons élémentaires au patch 6.9 et des âmes au patch 9.23.`
                      : ""}
                  </li>
                </ul>
                {data.coverage.from2016NonLpl.games > 0 ? (
                  <p>
                    Hors LPL,{" "}
                    <strong>{pct("fr", data.coverage.from2016NonLpl.ingame, data.coverage.from2016NonLpl.games)}</strong>{" "}
                    des parties ont un fichier Riot depuis 2016, soit {int("fr", data.coverage.from2016NonLpl.ingame)} sur{" "}
                    {int("fr", data.coverage.from2016NonLpl.games)}.
                  </p>
                ) : null}
                <CoverageTables locale="fr" data={data} />
              </>
            ) : (
              <>
                <MissingNotice locale="fr" />
                <ul className="list-disc space-y-2 pl-5 marker:text-muted">
                  <li>
                    <strong>Aucun fichier Riot en LPL.</strong> Leaguepedia n&apos;héberge aucun fichier Riot pour la
                    ligue chinoise, donc les stats en partie sont absentes pour cette ligue.
                  </li>
                  <li>
                    <strong>Couverture partielle avant 2016.</strong> Leaguepedia n&apos;héberge aucun fichier Riot avant
                    2014, et les fichiers Riot de 2014 et 2015 précèdent les dragons élémentaires du patch 6.9 et les âmes
                    du patch 9.23.
                  </li>
                </ul>
              </>
            )}
            <p>
              Données issues de <Ext href={LEAGUEPEDIA_URL}>Leaguepedia</Ext>, sous licence{" "}
              <Ext href={CC_BY_SA_URL} rel="noreferrer license">
                CC BY-SA 3.0
              </Ext>
              . Le tableau des {LEAGUE_COUNT} compétitions est sur{" "}
              <In href={`${PATHS.how.fr}#donnees`}>Comment Farsight fonctionne</In>.
            </p>
            <ExploreLinks
              locale="fr"
              label="Vérifier la couverture et les limites dans Farsight :"
              questions={["Types de dragons en LFL 2025", "First blood en LPL"]}
            />
          </>
        ),
      },
    ],
  };
}

function en(rawData: StudyData | null): StudyContent {
  const data = rawData && rawData.totalGames > 0 ? rawData : null;
  const released = data?.releaseDay ? day("en", data.releaseDay) : null;
  const extremes = sideExtremes(data);
  const spread = soulSpread("en", data);
  const gold = goldBucketsSummary(data);
  const firstBlood = objectiveByKey(data, "first_blood");
  const firstDragon = objectiveByKey(data, "first_dragon");
  const firstTower = objectiveByKey(data, "first_tower");
  const firstBaron = objectiveByKey(data, "first_baron");
  const topObjective = highestObjective(data);
  const era2014 = data?.coverage.eras.find((row) => row.key === "2014_2015") ?? null;
  const tied = data?.goldAt15.tiedGames ?? 0;

  const tieSentence =
    tied === 1
      ? " The 1 exact 0-gold tie is left out of the buckets."
      : tied > 1
        ? ` The ${int("en", tied)} exact 0-gold ties are left out of the buckets.`
        : "";

  const yearRange = data?.yearMin && data?.yearMax ? ` from ${data.yearMin} to ${data.yearMax}` : "";

  return {
    dated:
      data && released
        ? `Data as of ${released}. ${int("en", data.totalGames)} competitive games, ${int("en", data.totalIngameGames)} of them with Riot game files.`
        : "Figures computed at each deploy from Farsight's database.",
    sections: [
      {
        id: "methodology",
        label: "Scope and methodology",
        body: (
          <>
            {data ? <SummaryStrip locale="en" data={data} /> : <MissingNotice locale="en" />}
            <p>
              Every number on this page is computed each time the site is deployed, not daily, from Farsight&apos;s
              Postgres database, derived from <Ext href={LEAGUEPEDIA_URL}>Leaguepedia</Ext> under{" "}
              <Ext href={CC_BY_SA_URL} rel="noreferrer license">
                CC BY-SA 3.0
              </Ext>{" "}
              and the Riot game files hosted on the wiki. None of these figures are estimated or sampled.
            </p>
            <p>
              The queries cover the official stages of the {LEAGUE_COUNT} scoped competitions: regular season, playoffs,
              play-in and main event.
              {data && data.qualifierGames > 0
                ? ` The ${int("en", data.qualifierGames)} qualifier, promotion, relegation and placement games are left out of the ${int("en", data.allDbGames)} games in the database, matching Farsight's query tools.`
                : ""}
              {" "}When a stat is missing for a game or patch, it stays out of that denominator and never counts as zero.
            </p>
            <p>
              For how Farsight runs queries and the full {LEAGUE_COUNT}-league breakdown, see{" "}
              <In href={PATHS.how.en}>How Farsight works</In>. To see how Farsight compares with other LoL stats sites,
              read the <In href={PATHS.compare.en}>tool comparison</In>.
            </p>
          </>
        ),
      },
      {
        id: "sides",
        label: "Blue side vs red side",
        body: (
          <>
            {data && data.side.overall.games > 0 ? (
              <>
                <p>
                  Across {int("en", data.side.overall.games)} decided competitive games{yearRange}, blue side wins{" "}
                  <strong className="text-blue">{pct("en", data.side.overall.blueWins, data.side.overall.games)}</strong>{" "}
                  against{" "}
                  <strong className="text-red">{pct("en", data.side.overall.redWins, data.side.overall.games)}</strong>{" "}
                  for red side.
                  {extremes
                    ? ` Blue side wins more often in the competitions below, from ${pct("en", extremes.lowest.blueWins, extremes.lowest.games)} ${englishIn(extremes.lowest.short)} to ${pct("en", extremes.highest.blueWins, extremes.highest.games)} ${englishIn(extremes.highest.short)}.`
                    : ""}
                </p>
                <SideTable locale="en" data={data} />
              </>
            ) : (
              <MissingNotice locale="en" />
            )}
            <p className="text-xs text-muted">
              Game winners come from Leaguepedia scoreboards, including the LPL. Each row counts the league under its
              current name (LCK from 2016, LEC and LCS from 2019; for the LCS, the 2025 season was played as LTA North
              and counts only in the overall total). The linked competition hubs combine historical predecessors (OGN
              Champions, EU LCS, NA LCS), which explains slight differences in blue-side rates.
            </p>
            <ExploreLinks
              locale="en"
              label="Explore in Farsight:"
              questions={[
                "Teams with the best blue side winrate in LEC 2025",
                "Teams with the best blue side winrate at Worlds 2025",
              ]}
            />
          </>
        ),
      },
      {
        id: "dragons",
        label: "Dragon souls and Elder Dragon",
        body: (
          <>
            {data && data.dragons.soulEligibleGames > 0 ? (
              <>
                <p>
                  Since dragon souls arrived in patch 9.23, a team completes a soul in{" "}
                  <strong>{pct("en", data.dragons.soulGames, data.dragons.soulEligibleGames)}</strong> of{" "}
                  {int("en", data.dragons.soulEligibleGames)} timeline games.
                  {data.dragons.soulGames > 0 ? (
                    <>
                      {" "}That team wins{" "}
                      <strong className="text-accent">
                        {pct("en", data.dragons.soulWins, data.dragons.soulGames)}
                      </strong>{" "}
                      of the time.
                    </>
                  ) : null}
                  {spread
                    ? ` The ${spread.count === 6 ? "six" : int("en", spread.count)} elements span ${spread.points} points, from ${pct("en", spread.bottom.wins, spread.bottom.games)} for ${SOUL_NAMES.en[spread.bottom.kind]} to ${pct("en", spread.top.wins, spread.top.games)} for ${SOUL_NAMES.en[spread.top.kind]}.`
                    : ""}
                </p>
                <DragonSoulTable locale="en" data={data} />
                {data.dragons.elder.timelineGames > 0 && data.dragons.elder.games > 0 ? (
                  <p>
                    Elder Dragon is killed in {int("en", data.dragons.elder.games)} of{" "}
                    {int("en", data.dragons.elder.timelineGames)} timeline games since patch 6.9, or{" "}
                    {pct("en", data.dragons.elder.games, data.dragons.elder.timelineGames)}. The team that takes the
                    first Elder wins{" "}
                    <strong className="text-accent">
                      {pct("en", data.dragons.elder.firstWins, data.dragons.elder.games)}
                    </strong>{" "}
                    of those games. Both teams take at least one Elder in {int("en", data.dragons.elder.bothSidesGames)}{" "}
                    games.
                    {data.dragons.elder.soleSideGames > 0 ? (
                      <>
                        {" "}When only one side takes Elder, in {int("en", data.dragons.elder.soleSideGames)} games, that
                        side wins{" "}
                        <strong>
                          {pct("en", data.dragons.elder.soleSideWins, data.dragons.elder.soleSideGames)}
                        </strong>{" "}
                        of the time.
                      </>
                    ) : null}
                  </p>
                ) : null}
              </>
            ) : (
              <MissingNotice locale="en" />
            )}
            <p className="text-xs text-muted">
              A dragon soul goes to the first team with four elemental dragons from patch 9.23 onward, read from the
              timeline soul event or dragon count. Games with an unrecorded soul element stay in &quot;All dragon
              souls&quot; and are left out of per-element rows. Gaps of a point or less between neighbouring elements
              can be sampling noise, so the order is not a ranking of soul strength. Hextech and Chemtech souls were
              also added later than the original four, so their samples span different periods. These rates do not prove
              a cause: securing a soul or Elder Dragon often reflects a lead the team already built.
            </p>
            <ExploreLinks
              locale="en"
              label="Explore in Farsight:"
              questions={[
                "Dragon souls taken at Worlds 2025",
                "Teams that take the dragon soul most often at Worlds",
              ]}
            />
          </>
        ),
      },
      {
        id: "gold-15",
        label: "Gold lead at 15 minutes",
        body: (
          <>
            {data && data.goldAt15.games > 0 ? (
              <>
                <p>
                  {gold
                    ? `Across ${int("en", data.goldAt15.games)} games reaching 15 minutes with a timeline, the leading team's win rate goes from ${pct("en", gold.b1.wins, gold.b1.games)} under +1,000 gold to ${pct("en", gold.b3.wins, gold.b3.games)} between +3,000 and +3,999 gold, and reaches ${pct("en", gold.b5.wins, gold.b5.games)} from +5,000 gold upward. Only ${pct("en", gold.b5.games - gold.b5.wins, gold.b5.games)} of teams trailing by at least 5,000 gold at 15 minutes come back.`
                    : `Across ${int("en", data.goldAt15.games)} games reaching 15 minutes with a timeline, the table groups win rates by gold lead band.`}
                </p>
                <GoldAt15Table locale="en" data={data} />
              </>
            ) : (
              <MissingNotice locale="en" />
            )}
            <p className="text-xs text-muted">
              A game counts if it lasts at least 15 minutes and its timeline gives gold within 30 seconds of 15:00. Each
              game counts once, from the leading team&apos;s side.{tieSentence} These rates do not prove a cause. The
              stronger team may both take the lead and win the game.
            </p>
            <ExploreLinks
              locale="en"
              label="Explore in Farsight:"
              questions={[
                "Best gold diff at 15 in LCK 2025",
                "Teams with the best gold diff at 15 at Worlds 2025",
              ]}
            />
          </>
        ),
      },
      {
        id: "objectives",
        label: "First objectives",
        body: (
          <>
            {data && topObjective ? (
              <>
                <p>
                  {firstDragon && firstBlood && firstTower && firstBaron
                    ? `The team taking the first dragon wins ${pct("en", firstDragon.wins, firstDragon.games)} of games, and the team taking first blood wins ${pct("en", firstBlood.wins, firstBlood.games)}. The rate is ${pct("en", firstTower.wins, firstTower.games)} for first tower and ${pct("en", firstBaron.wins, firstBaron.games)} for first Baron Nashor${topObjective.key === "first_baron" ? ", the highest in this table" : ""}.`
                    : "Each first objective pairs with a different win rate from early game to late game."}
                </p>
                <FirstObjectivesTable locale="en" data={data} />
              </>
            ) : (
              <MissingNotice locale="en" />
            )}
            <p className="text-xs text-muted">
              These rates come from the post-game objective flags in Riot game files. Each row counts only games where
              the objective existed and was taken. Rift Herald begins in patch 5.22, and games ending without a Baron
              leave the First Baron denominator. These rates do not prove a cause. The stronger team may both take the
              objective and win the game.
            </p>
            <ExploreLinks
              locale="en"
              label="Explore in Farsight:"
              questions={[
                "Who takes the first dragon most often at MSI 2023?",
                "Teams that take first tower most often at Worlds 2025",
              ]}
            />
          </>
        ),
      },
      {
        id: "coverage",
        label: "Riot game file coverage and gaps",
        body: (
          <>
            {data ? (
              <>
                <p>
                  Scoreboards and drafts cover all {int("en", data.totalGames)} competitive games. In-game stats, such as
                  gold at 15 minutes, elemental dragons, souls and first objectives, come only from the{" "}
                  <strong>{int("en", data.totalIngameGames)} Riot game files</strong> hosted on Leaguepedia. Two gaps
                  explain nearly every game without a Riot game file.
                </p>
                <ul className="list-disc space-y-2 pl-5 marker:text-muted">
                  <li>
                    <strong>No Riot game files across {int("en", data.coverage.lplGames)} LPL games.</strong> Leaguepedia
                    hosts none for the Chinese league, and Farsight imports neither Oracle&apos;s Elixir nor live feeds.
                    LPL games count toward blue and red side win rates, never toward in-game sections.
                  </li>
                  <li>
                    <strong>
                      Partial pre-2016 coverage, with {int("en", data.coverage.pre2016.ingame)} Riot game files out of{" "}
                      {int("en", data.coverage.pre2016.games)} games.
                    </strong>{" "}
                    Leaguepedia hosts no Riot game files for 2011 to 2013.
                    {era2014 && era2014.games > 0
                      ? ` In 2014 and 2015, Riot game files cover ${pct("en", era2014.ingame, era2014.games)} of games, or ${int("en", era2014.ingame)} of ${int("en", era2014.games)}, before elemental dragons in patch 6.9 and dragon souls in patch 9.23.`
                      : ""}
                  </li>
                </ul>
                {data.coverage.from2016NonLpl.games > 0 ? (
                  <p>
                    Outside the LPL,{" "}
                    <strong>{pct("en", data.coverage.from2016NonLpl.ingame, data.coverage.from2016NonLpl.games)}</strong>{" "}
                    of games since 2016 have a Riot game file, or {int("en", data.coverage.from2016NonLpl.ingame)} of{" "}
                    {int("en", data.coverage.from2016NonLpl.games)}.
                  </p>
                ) : null}
                <CoverageTables locale="en" data={data} />
              </>
            ) : (
              <>
                <MissingNotice locale="en" />
                <ul className="list-disc space-y-2 pl-5 marker:text-muted">
                  <li>
                    <strong>No Riot game files for the LPL.</strong> Leaguepedia hosts none for the Chinese league, so
                    in-game statistics are absent for that league.
                  </li>
                  <li>
                    <strong>Partial pre-2016 coverage.</strong> Leaguepedia hosts no Riot game files before 2014, and the
                    Riot game files from 2014 and 2015 predate elemental dragons in patch 6.9 and dragon souls in patch
                    9.23.
                  </li>
                </ul>
              </>
            )}
            <p>
              Data comes from <Ext href={LEAGUEPEDIA_URL}>Leaguepedia</Ext>, under{" "}
              <Ext href={CC_BY_SA_URL} rel="noreferrer license">
                CC BY-SA 3.0
              </Ext>
              . The {LEAGUE_COUNT}-competition table is on <In href={`${PATHS.how.en}#data`}>How Farsight works</In>.
            </p>
            <ExploreLinks
              locale="en"
              label="Check coverage and limits in Farsight:"
              questions={["Dragon souls taken in LFL 2025", "First blood in LPL"]}
            />
          </>
        ),
      },
    ],
  };
}

const CONTENT: Record<Locale, (data: StudyData | null) => StudyContent> = { fr, en };

export const studyContent = (locale: Locale, data: StudyData | null) => CONTENT[locale](data);
