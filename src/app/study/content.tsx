import Link from "next/link";
import type { ReactNode } from "react";
import { DRAGON_LABELS } from "@/lib/domain/dragons";
import { englishIn, frenchIn, LEAGUES } from "@/lib/domain/leagues";
import { YEAR_MIN } from "@/lib/domain/years";
import { numberFormat, percent } from "@/lib/locale";
import { type ContentSection, Ext } from "../content-page";
import { type Locale, PATHS } from "../i18n/locales";
import { questionPath } from "../question-link";
import { CC_BY_SA_URL, TEXT_LINK } from "../site-footer";
import type { EraKey, FirstObjectiveKey, GoldBucketKey, SoulKind, StudyData } from "./data";

const LEAGUEPEDIA_URL = "https://lol.fandom.com";
const LEAGUE_COUNT = LEAGUES.length;

export const STUDY: Record<Locale, { title: string; description: string; trail: string; toc: string }> = {
  fr: {
    title: "Étude empirique sur les données Riot de l'esport LoL",
    description:
      "Chiffres mesurés sur les matchs pros LoL de Farsight : côté bleu/rouge, âmes du dragon, ancestral, avance d'or à 15 min et premiers objectifs.",
    trail: "étude",
    toc: "Sommaire",
  },
  en: {
    title: "Empirical study of Riot match data in pro LoL",
    description:
      "Measured rates across pro LoL games in Farsight: blue vs red side, dragon souls, Elder Dragon, gold leads at 15 min and first objectives.",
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

function SideBar({ blueShare }: { blueShare: number }) {
  const clamped = Math.max(0, Math.min(100, blueShare));

  return (
    <div aria-hidden="true" className="flex h-2 w-24 overflow-hidden bg-line/40 sm:w-28">
      <div className="h-full bg-blue" style={{ width: `${clamped.toFixed(1)}%` }} />
      <div className="h-full bg-red" style={{ width: `${(100 - clamped).toFixed(1)}%` }} />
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
        ? "Les chiffres de cette étude sont calculés au moment du build sur la base Postgres de Farsight. Ce build a tourné sans base connectée, donc les tableaux agrégés sont masqués ici. La méthode et les liens vers l'agent restent disponibles."
        : "The figures on this page are computed at build time from Farsight's Postgres database. This build ran without a database connection, so the aggregated tables are hidden here. The methodology and links into the agent remain available."}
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
          { label: "With Riot match files", value: int(locale, data.totalIngameGames), sub: `${riotRate} of total`, tone: "" },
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
    "2014_2015": { period: "2014–2015", note: "Fichiers match-v4 partiels, avant les dragons élémentaires du patch 6.9." },
    "2016_2019": { period: "2016–2019", note: "Dragons élémentaires dès 2016, sans âme jusqu'au patch 9.23." },
    "2020_plus": { period: "2020 et après", note: "Chronologies complètes avec âmes du dragon, hors LPL." },
  },
  en: {
    "2011_2013": { period: "2011–2013", note: "No Riot match files hosted on Leaguepedia." },
    "2014_2015": { period: "2014–2015", note: "Partial match-v4 files, before elemental dragons in patch 6.9." },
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
          {data.side.leagues.map((row) => (
            <tr key={row.name}>
              <th scope="row" className={`${cell} whitespace-nowrap font-normal`}>
                <span className="font-semibold">{row.short}</span>{" "}
                <span className="hidden text-muted sm:inline">· {row.name}</span>
              </th>
              <td className={`${cell} whitespace-nowrap text-muted tabular-nums`}>
                {row.yearMin}–{row.yearMax}
              </td>
              <td className={num}>{int(locale, row.games)}</td>
              <td className={`${num} font-semibold text-blue`}>{pct(locale, row.blueWins, row.games)}</td>
              <td className={`${num} text-red`}>{pct(locale, row.redWins, row.games)}</td>
              <td className={cell}>
                <SideBar blueShare={share(row.blueWins, row.games)} />
              </td>
            </tr>
          ))}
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
              <SideBar blueShare={overallBlue} />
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
          bar: "Conversion",
          allSouls: "Toutes âmes confondues",
          elder: "Premier dragon ancestral",
        }
      : {
          caption: "Win rate by dragon soul element and Elder Dragon",
          objective: "Soul / dragon",
          games: "Games",
          wins: "Wins",
          winrate: "Win %",
          bar: "Conversion",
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
          winrate: "% victoire",
          comeback: "% remontée",
          bar: "Conversion",
        }
      : {
          caption: "Game win rate by team gold lead at 15 minutes",
          bucket: "Gold lead at 15 min",
          games: "Games",
          wins: "Wins",
          winrate: "Win %",
          comeback: "Comeback %",
          bar: "Conversion",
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
          bar: "Conversion",
        }
      : {
          caption: "Win conversion rate for teams securing each first objective",
          objective: "First objective",
          games: "Games",
          wins: "Wins",
          winrate: "Win %",
          bar: "Conversion",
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
          eraCaption: "Riot match file coverage by era",
          era: "Era",
          games: "Games",
          ingame: "With Riot files",
          rate: "Coverage",
          note: "Notes",
          leagueCaption: "Riot match file coverage by competition",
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
            {data.coverage.majorLeagues.map((row) => (
              <tr key={row.name}>
                <th scope="row" className={`${cell} font-normal`}>
                  <span className="font-semibold">{row.short}</span>{" "}
                  <span className="text-muted">· {row.name}</span>
                </th>
                <td className={num}>{int(locale, row.games)}</td>
                <td className={`${num} ${row.ingame === 0 ? "font-semibold text-accent" : ""}`}>{int(locale, row.ingame)}</td>
                <td className={`${num} ${row.ingame === 0 ? "text-accent" : "text-muted"}`}>
                  {pct(locale, row.ingame, row.games)}
                </td>
              </tr>
            ))}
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
  if (!data || data.side.leagues.length < 2) return null;
  const sorted = [...data.side.leagues].sort((a, b) => share(a.blueWins, a.games) - share(b.blueWins, b.games));

  return { lowest: sorted[0], highest: sorted[sorted.length - 1] };
}

function objectiveByKey(data: StudyData | null, key: FirstObjectiveKey) {
  return data?.firstObjectives.find((row) => row.key === key) ?? null;
}

function fr(data: StudyData | null): StudyContent {
  const released = data?.releaseDay ? day("fr", data.releaseDay) : null;
  const extremes = sideExtremes(data);
  const topSoul = data?.dragons.souls[0];
  const bottomSoul = data?.dragons.souls[data.dragons.souls.length - 1];
  const bucket1k = data?.goldAt15.buckets.find((b) => b.key === "1_999");
  const bucket3k = data?.goldAt15.buckets.find((b) => b.key === "3000_3999");
  const bucket5k = data?.goldAt15.buckets.find((b) => b.key === "5000_plus");
  const firstBlood = objectiveByKey(data, "first_blood");
  const firstDragon = objectiveByKey(data, "first_dragon");
  const firstTower = objectiveByKey(data, "first_tower");
  const firstBaron = objectiveByKey(data, "first_baron");

  return {
    dated:
      data && released
        ? `Calculé le ${released} sur ${int("fr", data.totalGames)} parties compétitives, dont ${int("fr", data.totalIngameGames)} avec fichiers Riot.`
        : "Étude calculée au build sur les fichiers Riot de Farsight.",
    sections: [
      {
        id: "methode",
        label: "Périmètre et méthode",
        body: (
          <>
            {data ? <SummaryStrip locale="fr" data={data} /> : <MissingNotice locale="fr" />}
            <p>
              Chaque chiffre de cette page est calculé au moment du build sur la base Postgres de Farsight, dérivée de{" "}
              <Ext href={LEAGUEPEDIA_URL}>Leaguepedia</Ext> sous licence{" "}
              <Ext href={CC_BY_SA_URL} rel="noreferrer license">
                CC BY-SA 3.0
              </Ext>{" "}
              et des fichiers Riot hébergés sur le wiki. Aucun chiffre n&apos;est estimé ou échantillonné.
            </p>
            <p>
              Les requêtes couvrent les phases officielles des {LEAGUE_COUNT} compétitions du périmètre : saison
              régulière, playoffs, play-in et tournoi principal.
              {data && data.qualifierGames > 0
                ? ` Les ${int("fr", data.qualifierGames)} matchs de qualification régionale sont écartés des ${int("fr", data.allDbGames)} parties de la base, comme dans les réponses de l'agent.`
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
            {data ? (
              <>
                <p>
                  Sur {int("fr", data.side.overall.games)} parties compétitives décidées entre {data.yearMin} et{" "}
                  {data.yearMax}, le côté bleu gagne{" "}
                  <strong className="text-blue">{pct("fr", data.side.overall.blueWins, data.side.overall.games)}</strong>{" "}
                  des matchs contre{" "}
                  <strong className="text-red">{pct("fr", data.side.overall.redWins, data.side.overall.games)}</strong>{" "}
                  pour le côté rouge.
                  {extremes
                    ? ` Cet écart se retrouve dans chaque grande ligue, de ${pct("fr", extremes.lowest.blueWins, extremes.lowest.games)} ${frenchIn(extremes.lowest.short)} à ${pct("fr", extremes.highest.blueWins, extremes.highest.games)} ${frenchIn(extremes.highest.short)}.`
                    : ""}
                </p>
                <SideTable locale="fr" data={data} />
              </>
            ) : (
              <MissingNotice locale="fr" />
            )}
            <p className="text-xs text-muted">
              Les vainqueurs viennent des feuilles de match Leaguepedia, LPL comprise. Chaque ligne suit le nom officiel
              de la ligue sur sa période, soit la LCK depuis 2016 et la LEC et les LCS depuis 2019. Les saisons OGN
              Champions, EU LCS et NA LCS restent comptées dans le total global.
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
            {data ? (
              <>
                <p>
                  Depuis l&apos;arrivée des âmes du dragon au patch 9.23, une équipe obtient l&apos;âme dans{" "}
                  <strong>{pct("fr", data.dragons.soulGames, data.dragons.soulEligibleGames)}</strong> des{" "}
                  {int("fr", data.dragons.soulEligibleGames)} parties avec chronologie. Cette équipe remporte la partie{" "}
                  <strong className="text-accent">
                    {pct("fr", data.dragons.soulWins, data.dragons.soulGames)}
                  </strong>{" "}
                  du temps.
                  {topSoul && bottomSoul
                    ? ` Les six éléments restent proches. L'${SOUL_NAMES.fr[topSoul.kind].toLowerCase()} arrive en tête à ${pct("fr", topSoul.wins, topSoul.games)}, contre ${pct("fr", bottomSoul.wins, bottomSoul.games)} pour l'${SOUL_NAMES.fr[bottomSoul.kind].toLowerCase()}.`
                    : ""}
                </p>
                <DragonSoulTable locale="fr" data={data} />
                <p>
                  Le dragon ancestral est tué dans {int("fr", data.dragons.elder.games)} des{" "}
                  {int("fr", data.dragons.elder.timelineGames)} parties avec chronologie depuis le patch 6.9, soit{" "}
                  {pct("fr", data.dragons.elder.games, data.dragons.elder.timelineGames)}. L&apos;équipe qui prend le
                  premier dragon ancestral gagne{" "}
                  <strong className="text-accent">
                    {pct("fr", data.dragons.elder.firstWins, data.dragons.elder.games)}
                  </strong>{" "}
                  de ces matchs. Les deux équipes en prennent au moins un dans{" "}
                  {int("fr", data.dragons.elder.bothSidesGames)} parties. Quand une seule équipe décroche un dragon
                  ancestral, sur {int("fr", data.dragons.elder.soleSideGames)} parties, elle gagne{" "}
                  <strong>{pct("fr", data.dragons.elder.soleSideWins, data.dragons.elder.soleSideGames)}</strong> du
                  temps.
                </p>
              </>
            ) : (
              <MissingNotice locale="fr" />
            )}
            <p className="text-xs text-muted">
              L&apos;âme revient à la première équipe à quatre dragons élémentaires depuis le patch 9.23, d&apos;après
              l&apos;évènement de chronologie ou le décompte des dragons. Les parties où l&apos;âme est attribuée sans
              élément connu restent dans « Toutes âmes confondues » et sortent du détail par élément.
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
            {data ? (
              <>
                <p>
                  Sur {int("fr", data.goldAt15.games)} parties atteignant 15 minutes avec une chronologie, chaque tranche
                  de 1 000 pièces d&apos;or d&apos;avance augmente le taux de victoire.
                  {bucket1k && bucket3k && bucket5k
                    ? ` Il passe de ${pct("fr", bucket1k.wins, bucket1k.games)} sous les +1 000 d'or à ${pct("fr", bucket3k.wins, bucket3k.games)} entre +3 000 et +3 999 d'or, puis atteint ${pct("fr", bucket5k.wins, bucket5k.games)} au-delà de +5 000 d'or. Seules ${pct("fr", bucket5k.games - bucket5k.wins, bucket5k.games)} des équipes menées de 5 000 d'or à 15 minutes remontent.`
                    : ""}
                </p>
                <GoldAt15Table locale="fr" data={data} />
              </>
            ) : (
              <MissingNotice locale="fr" />
            )}
            <p className="text-xs text-muted">
              La mesure à 15 minutes exige que la durée du match et la dernière trame de la chronologie atteignent 15:00,
              avec une tolérance de 30 secondes sur l&apos;horodatage. Chaque partie non nulle compte une fois, du point
              de vue de l&apos;équipe en tête.
              {data && data.goldAt15.tiedGames > 0
                ? ` Les ${int("fr", data.goldAt15.tiedGames)} égalité${data.goldAt15.tiedGames > 1 ? "s" : ""} exacte${data.goldAt15.tiedGames > 1 ? "s" : ""} à 0 d'or ne figurent pas dans les tranches.`
                : ""}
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
            {data ? (
              <>
                <p>
                  {firstDragon && firstBlood && firstTower && firstBaron
                    ? `Le premier dragon aboutit à une victoire dans ${pct("fr", firstDragon.wins, firstDragon.games)} des parties, et le first blood dans ${pct("fr", firstBlood.wins, firstBlood.games)}. La première tourelle fait monter ce taux à ${pct("fr", firstTower.wins, firstTower.games)}. Le premier baron Nashor atteint ${pct("fr", firstBaron.wins, firstBaron.games)}, le taux le plus élevé de ce tableau.`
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
              sort du dénominateur du premier baron.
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
                  Leaguepedia. Deux manques expliquent presque tous les écarts.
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
                    Aucun fichier Riot n&apos;existe entre 2011 et 2013. En 2014 et 2015, les fichiers match-v4 couvrent
                    la moitié des matchs, avant l&apos;arrivée des dragons élémentaires au patch 6.9 et des âmes au
                    patch 9.23.
                  </li>
                  <li>
                    <strong>
                      {pct("fr", data.coverage.from2016NonLpl.ingame, data.coverage.from2016NonLpl.games)} de couverture
                      depuis 2016 hors LPL.
                    </strong>{" "}
                    Cela représente {int("fr", data.coverage.from2016NonLpl.ingame)} fichiers Riot sur{" "}
                    {int("fr", data.coverage.from2016NonLpl.games)} parties.
                  </li>
                </ul>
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
                    <strong>Couverture partielle avant 2016.</strong> Aucun fichier Riot n&apos;existe avant 2014, et les
                    fichiers match-v4 de 2014 et 2015 précèdent les dragons élémentaires du patch 6.9 et les âmes du
                    patch 9.23.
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

function en(data: StudyData | null): StudyContent {
  const released = data?.releaseDay ? day("en", data.releaseDay) : null;
  const extremes = sideExtremes(data);
  const topSoul = data?.dragons.souls[0];
  const bottomSoul = data?.dragons.souls[data.dragons.souls.length - 1];
  const bucket1k = data?.goldAt15.buckets.find((b) => b.key === "1_999");
  const bucket3k = data?.goldAt15.buckets.find((b) => b.key === "3000_3999");
  const bucket5k = data?.goldAt15.buckets.find((b) => b.key === "5000_plus");
  const firstBlood = objectiveByKey(data, "first_blood");
  const firstDragon = objectiveByKey(data, "first_dragon");
  const firstTower = objectiveByKey(data, "first_tower");
  const firstBaron = objectiveByKey(data, "first_baron");

  return {
    dated:
      data && released
        ? `Computed on ${released} across ${int("en", data.totalGames)} competitive games, including ${int("en", data.totalIngameGames)} with Riot match files.`
        : "Empirical study computed at build time from Farsight's Riot match files.",
    sections: [
      {
        id: "methodology",
        label: "Scope and methodology",
        body: (
          <>
            {data ? <SummaryStrip locale="en" data={data} /> : <MissingNotice locale="en" />}
            <p>
              Every number on this page is computed at build time from Farsight&apos;s Postgres database, derived from{" "}
              <Ext href={LEAGUEPEDIA_URL}>Leaguepedia</Ext> under{" "}
              <Ext href={CC_BY_SA_URL} rel="noreferrer license">
                CC BY-SA 3.0
              </Ext>{" "}
              and the Riot match files hosted on the wiki. None of these figures are estimated or sampled.
            </p>
            <p>
              The queries cover the official stages of the {LEAGUE_COUNT} scoped competitions: regular season, playoffs,
              play-in and main event.
              {data && data.qualifierGames > 0
                ? ` The ${int("en", data.qualifierGames)} regional qualifier games are excluded from the ${int("en", data.allDbGames)} total games in the database, matching Farsight's query tools.`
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
        label: "Blue side vs Red side",
        body: (
          <>
            {data ? (
              <>
                <p>
                  Across {int("en", data.side.overall.games)} decided competitive games from {data.yearMin} to{" "}
                  {data.yearMax}, blue side wins{" "}
                  <strong className="text-blue">{pct("en", data.side.overall.blueWins, data.side.overall.games)}</strong>{" "}
                  against{" "}
                  <strong className="text-red">{pct("en", data.side.overall.redWins, data.side.overall.games)}</strong>{" "}
                  for red side.
                  {extremes
                    ? ` Every major competition tilts blue, from ${pct("en", extremes.lowest.blueWins, extremes.lowest.games)} ${englishIn(extremes.lowest.short)} to ${pct("en", extremes.highest.blueWins, extremes.highest.games)} ${englishIn(extremes.highest.short)}.`
                    : ""}
                </p>
                <SideTable locale="en" data={data} />
              </>
            ) : (
              <MissingNotice locale="en" />
            )}
            <p className="text-xs text-muted">
              Match winners come from Leaguepedia scoreboards, including the LPL. Each row covers that league&apos;s
              official era, with LCK from 2016 and LEC and LCS from 2019. Historical OGN Champions, EU LCS and NA LCS
              seasons stay in the overall total.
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
            {data ? (
              <>
                <p>
                  Since dragon souls arrived in patch 9.23, a team completes a soul in{" "}
                  <strong>{pct("en", data.dragons.soulGames, data.dragons.soulEligibleGames)}</strong> of{" "}
                  {int("en", data.dragons.soulEligibleGames)} timeline games. That team wins{" "}
                  <strong className="text-accent">
                    {pct("en", data.dragons.soulWins, data.dragons.soulGames)}
                  </strong>{" "}
                  of the time.
                  {topSoul && bottomSoul
                    ? ` The six elements sit close together. ${SOUL_NAMES.en[topSoul.kind]} leads at ${pct("en", topSoul.wins, topSoul.games)}, while ${SOUL_NAMES.en[bottomSoul.kind]} is lowest at ${pct("en", bottomSoul.wins, bottomSoul.games)}.`
                    : ""}
                </p>
                <DragonSoulTable locale="en" data={data} />
                <p>
                  Elder Dragon is killed in {int("en", data.dragons.elder.games)} of{" "}
                  {int("en", data.dragons.elder.timelineGames)} timeline games since patch 6.9, or{" "}
                  {pct("en", data.dragons.elder.games, data.dragons.elder.timelineGames)}. The team that takes the first
                  Elder wins{" "}
                  <strong className="text-accent">
                    {pct("en", data.dragons.elder.firstWins, data.dragons.elder.games)}
                  </strong>{" "}
                  of those games. Both teams take at least one Elder in {int("en", data.dragons.elder.bothSidesGames)}{" "}
                  games. When only one side takes Elder, in {int("en", data.dragons.elder.soleSideGames)} games, that side
                  wins{" "}
                  <strong>{pct("en", data.dragons.elder.soleSideWins, data.dragons.elder.soleSideGames)}</strong> of the
                  time.
                </p>
              </>
            ) : (
              <MissingNotice locale="en" />
            )}
            <p className="text-xs text-muted">
              A dragon soul goes to the first team with four elemental dragons from patch 9.23 onward, read from the
              timeline soul event or dragon count. Games with an unrecorded soul element stay in &quot;All dragon
              souls&quot; and are left out of per-element rows.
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
            {data ? (
              <>
                <p>
                  Across {int("en", data.goldAt15.games)} games reaching 15 minutes with a timeline, each extra 1,000 gold
                  at 15 minutes raises win probability.
                  {bucket1k && bucket3k && bucket5k
                    ? ` Win rate climbs from ${pct("en", bucket1k.wins, bucket1k.games)} under +1,000 gold to ${pct("en", bucket3k.wins, bucket3k.games)} between +3,000 and +3,999 gold, then reaches ${pct("en", bucket5k.wins, bucket5k.games)} past +5,000 gold. Only ${pct("en", bucket5k.games - bucket5k.wins, bucket5k.games)} of teams trailing by 5,000 gold at 15 minutes come back.`
                    : ""}
                </p>
                <GoldAt15Table locale="en" data={data} />
              </>
            ) : (
              <MissingNotice locale="en" />
            )}
            <p className="text-xs text-muted">
              A 15-minute snapshot requires both game duration and the final timeline frame to reach 15:00, within 30
              seconds of the timestamp. Each non-tied game counts once from the leading team&apos;s side.
              {data && data.goldAt15.tiedGames > 0
                ? ` The ${int("en", data.goldAt15.tiedGames)} exact 0-gold tie${data.goldAt15.tiedGames === 1 ? "" : "s"} are left out of the buckets.`
                : ""}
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
            {data ? (
              <>
                <p>
                  {firstDragon && firstBlood && firstTower && firstBaron
                    ? `The team taking the first dragon wins ${pct("en", firstDragon.wins, firstDragon.games)} of games, and the team taking first blood wins ${pct("en", firstBlood.wins, firstBlood.games)}. First tower raises that rate to ${pct("en", firstTower.wins, firstTower.games)}. First Baron Nashor reaches ${pct("en", firstBaron.wins, firstBaron.games)}, the highest rate in this table.`
                    : "Each first objective converts at a different rate from early game to late game."}
                </p>
                <FirstObjectivesTable locale="en" data={data} />
              </>
            ) : (
              <MissingNotice locale="en" />
            )}
            <p className="text-xs text-muted">
              These rates come from the post-game objective flags in Riot match files. Each row counts only games where
              the objective existed and was killed. Rift Herald begins in patch 5.22, and games ending without a Baron
              leave the First Baron denominator.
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
        label: "Riot match file coverage and gaps",
        body: (
          <>
            {data ? (
              <>
                <p>
                  Scoreboards and drafts cover all {int("en", data.totalGames)} competitive games. In-game stats, such as
                  gold at 15 minutes, elemental dragons, souls and first objectives, come only from the{" "}
                  <strong>{int("en", data.totalIngameGames)} Riot match files</strong> hosted on Leaguepedia. Two gaps
                  explain nearly every missing game.
                </p>
                <ul className="list-disc space-y-2 pl-5 marker:text-muted">
                  <li>
                    <strong>No Riot match files across {int("en", data.coverage.lplGames)} LPL games.</strong> Leaguepedia
                    hosts none for the Chinese league, and Farsight imports neither Oracle&apos;s Elixir nor live feeds.
                    LPL games count toward blue and red side win rates, never toward in-game sections.
                  </li>
                  <li>
                    <strong>
                      Partial pre-2016 coverage, with {int("en", data.coverage.pre2016.ingame)} Riot match files out of{" "}
                      {int("en", data.coverage.pre2016.games)} games.
                    </strong>{" "}
                    No Riot match files exist from 2011 to 2013. In 2014 and 2015, match-v4 files cover half the games,
                    before elemental dragons in patch 6.9 and dragon souls in patch 9.23.
                  </li>
                  <li>
                    <strong>
                      {pct("en", data.coverage.from2016NonLpl.ingame, data.coverage.from2016NonLpl.games)} coverage from
                      2016 onward outside the LPL.
                    </strong>{" "}
                    That equals {int("en", data.coverage.from2016NonLpl.ingame)} Riot match files out of{" "}
                    {int("en", data.coverage.from2016NonLpl.games)} games.
                  </li>
                </ul>
                <CoverageTables locale="en" data={data} />
              </>
            ) : (
              <>
                <MissingNotice locale="en" />
                <ul className="list-disc space-y-2 pl-5 marker:text-muted">
                  <li>
                    <strong>No Riot match files for the LPL.</strong> Leaguepedia hosts none for the Chinese league, so
                    in-game statistics are absent for that league.
                  </li>
                  <li>
                    <strong>Partial pre-2016 coverage.</strong> No Riot match files exist before 2014, and 2014 and 2015
                    match-v4 files predate elemental dragons in patch 6.9 and dragon souls in patch 9.23.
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
