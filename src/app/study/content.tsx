import Link from "next/link";
import type { ReactNode } from "react";
import { DRAGON_LABELS } from "@/lib/domain/dragons";
import { LEAGUES } from "@/lib/domain/leagues";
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
    title: "Étude empirique : les données Riot de l'esport LoL",
    description:
      "Étude empirique sur les parties pros LoL de Farsight : côté bleu/rouge, âmes du dragon, dragon ancestral, avance d'or à 15 min et premiers objectifs.",
    trail: "étude",
    toc: "Sommaire",
  },
  en: {
    title: "Empirical study: Riot game data across pro LoL",
    description:
      "Empirical study across pro LoL games in Farsight: blue vs red side, dragon souls, Elder Dragon, gold lead at 15 min and first-objective win rates.",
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
        ? "Les chiffres de cette étude sont calculés au moment du build à partir de la base Postgres de Farsight. Ce build ayant été produit sans base de données connectée, les tableaux agrégés ne sont pas affichés ici ; la méthodologie et les liens vers l'agent restent disponibles."
        : "The figures in this study are computed at build time from Farsight's Postgres database. Because this build ran without a database connection, the aggregated tables are omitted here; the methodology and links into the agent remain available."}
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
          { label: "Avec détail Riot JSON", value: int(locale, data.totalIngameGames), sub: `${riotRate} du total`, tone: "" },
          { label: "Victoires côté bleu", value: blueRate, sub: `contre ${redRate} côté rouge`, tone: "text-blue" },
          { label: "Victoires avec âme", value: soulRate, sub: `sur ${int(locale, data.dragons.soulGames)} âmes`, tone: "text-accent" },
        ]
      : [
          { label: "Competitive games", value: int(locale, data.totalGames), sub: `${LEAGUE_COUNT} leagues · ${span}`, tone: "" },
          { label: "With Riot JSON detail", value: int(locale, data.totalIngameGames), sub: `${riotRate} of total`, tone: "" },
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
    "2011_2013": { period: "2011–2013", note: "Aucun fichier Riot sur Leaguepedia" },
    "2014_2015": { period: "2014–2015", note: "Match-v4 partiel, avant les éléments de dragon (patch 6.9)" },
    "2016_2019": { period: "2016–2019", note: "Dragons élémentaires dès 2016, sans âme jusqu'au patch 9.23" },
    "2020_plus": { period: "2020 et après", note: "Chronologies complètes avec âmes du dragon (hors LPL)" },
  },
  en: {
    "2011_2013": { period: "2011–2013", note: "No Riot game files hosted on Leaguepedia" },
    "2014_2015": { period: "2014–2015", note: "Partial match-v4 files, before elemental dragons (patch 6.9)" },
    "2016_2019": { period: "2016–2019", note: "Elemental dragons from 2016, no dragon souls until patch 9.23" },
    "2020_plus": { period: "2020 onward", note: "Full modern timelines with dragon souls (outside LPL)" },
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
          ingame: "Avec détail Riot",
          rate: "Couverture",
          note: "Remarque",
          leagueCaption: "Couverture des fichiers Riot par compétition",
          competition: "Compétition",
          others: (count: number) => `${count} autres compétitions`,
          total: "Total compétitif",
        }
      : {
          eraCaption: "Riot JSON coverage by era",
          era: "Era",
          games: "Games",
          ingame: "With Riot detail",
          rate: "Coverage",
          note: "Notes",
          leagueCaption: "Riot JSON coverage by competition",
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

function fr(data: StudyData | null): StudyContent {
  const released = data?.releaseDay ? day("fr", data.releaseDay) : null;
  const topSoul = data?.dragons.souls[0];
  const bottomSoul = data?.dragons.souls[data.dragons.souls.length - 1];
  const bucket3k = data?.goldAt15.buckets.find((b) => b.key === "3000_3999");
  const bucket5k = data?.goldAt15.buckets.find((b) => b.key === "5000_plus");

  return {
    dated:
      data && released
        ? `Calculé le ${released} sur ${int("fr", data.totalGames)} parties compétitives (${int("fr", data.totalIngameGames)} avec fichiers Riot).`
        : "Étude calculée au build sur les données Riot de Farsight.",
    sections: [
      {
        id: "methode",
        label: "Périmètre et méthode",
        body: (
          <>
            {data ? <SummaryStrip locale="fr" data={data} /> : <MissingNotice locale="fr" />}
            <p>
              Chaque chiffre de cette page est calculé au moment du build directement depuis la base Postgres de
              Farsight, dérivée de <Ext href={LEAGUEPEDIA_URL}>Leaguepedia</Ext> (
              <Ext href={CC_BY_SA_URL} rel="noreferrer license">
                CC BY-SA 3.0
              </Ext>
              ) et des fichiers JSON de match Riot que Leaguepedia héberge. Aucune estimation, aucun échantillonnage.
            </p>
            <p>
              Pour rester cohérent avec les réponses de l&apos;agent, les calculs portent sur les phases officielles des{" "}
              {LEAGUE_COUNT} compétitions du périmètre (saison régulière, playoffs, play-in et tournoi principal)
              {data && data.qualifierGames > 0
                ? `, soit ${int("fr", data.totalGames)} parties compétitives (${int("fr", data.qualifierGames)} matchs de qualification régionale écartés sur ${int("fr", data.allDbGames)} parties en base)`
                : ""}
              . Une métrique non mesurable sur une partie ou une époque reste absente (<code>NULL</code>), jamais
              comptée comme zéro.
            </p>
            <p>
              Pour le fonctionnement des requêtes et la couverture détaillée des {LEAGUE_COUNT} ligues, voir{" "}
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
                  Sur {int("fr", data.side.overall.games)} parties compétitives décidées ({data.yearMin}–{data.yearMax}
                  ), le côté bleu s&apos;impose dans{" "}
                  <strong className="text-blue">{pct("fr", data.side.overall.blueWins, data.side.overall.games)}</strong>{" "}
                  des matchs contre{" "}
                  <strong className="text-red">{pct("fr", data.side.overall.redWins, data.side.overall.games)}</strong>{" "}
                  pour le côté rouge. L&apos;avantage du premier pick et de la géométrie de la carte reste constant
                  d&apos;une ligue majeure à l&apos;autre, des Worlds à la LFL.
                </p>
                <SideTable locale="fr" data={data} />
              </>
            ) : (
              <MissingNotice locale="fr" />
            )}
            <p className="text-xs text-muted">
              Méthode : résultat issu des feuilles de match Leaguepedia (toutes ligues, LPL comprise). Chaque ligne suit
              le nom officiel de la ligue sur sa période (LCK depuis 2016, LEC et LCS depuis 2019 ; les périodes
              historiques OGN Champions, EU LCS et NA LCS sont incluses dans le total global).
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
                  Depuis l&apos;introduction des âmes du dragon (patch 9.23), une équipe obtient l&apos;âme dans{" "}
                  <strong>{pct("fr", data.dragons.soulGames, data.dragons.soulEligibleGames)}</strong> des{" "}
                  {int("fr", data.dragons.soulEligibleGames)} parties avec chronologie Riot, et remporte la partie{" "}
                  <strong className="text-accent">
                    {pct("fr", data.dragons.soulWins, data.dragons.soulGames)}
                  </strong>{" "}
                  du temps.
                  {topSoul && bottomSoul
                    ? ` L'écart entre éléments reste resserré : l'${SOUL_NAMES.fr[topSoul.kind].toLowerCase()} mène à ${pct("fr", topSoul.wins, topSoul.games)}, tandis que l'${SOUL_NAMES.fr[bottomSoul.kind].toLowerCase()} ferme la marche à ${pct("fr", bottomSoul.wins, bottomSoul.games)}.`
                    : ""}
                </p>
                <DragonSoulTable locale="fr" data={data} />
                <p>
                  Le <strong>dragon ancestral</strong> apparaît dans {int("fr", data.dragons.elder.games)} parties sur{" "}
                  {int("fr", data.dragons.elder.timelineGames)} chronologies depuis le patch 6.9 (
                  {pct("fr", data.dragons.elder.games, data.dragons.elder.timelineGames)}). L&apos;équipe qui sécurise le
                  premier dragon ancestral gagne{" "}
                  <strong className="text-accent">
                    {pct("fr", data.dragons.elder.firstWins, data.dragons.elder.games)}
                  </strong>{" "}
                  du temps. Dans {int("fr", data.dragons.elder.bothSidesGames)} parties, les deux équipes en ont pris au
                  moins un ; lorsqu&apos;une seule équipe décroche un ancestral (
                  {int("fr", data.dragons.elder.soleSideGames)} parties), elle l&apos;emporte dans{" "}
                  <strong>{pct("fr", data.dragons.elder.soleSideWins, data.dragons.elder.soleSideGames)}</strong> des
                  cas.
                </p>
              </>
            ) : (
              <MissingNotice locale="fr" />
            )}
            <p className="text-xs text-muted">
              Méthode : l&apos;âme revient à la première équipe atteignant quatre dragons élémentaires depuis le patch
              9.23 (évènement Riot <code>DRAGON_SOUL_GIVEN</code> ou décompte des dragons en chronologie). Les parties
              où l&apos;âme est prise sans élément renseigné restent dans le total « Toutes âmes » et sont exclues du
              détail par élément.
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
                  Sur {int("fr", data.goldAt15.games)} parties atteignant 15:00 avec une chronologie Riot, chaque palier
                  de 1 000 pièces d&apos;or d&apos;avance fait nettement grimper la probabilité de victoire.
                  {bucket3k && bucket5k
                    ? ` Entre +3 000 et +3 999 d'or à 15 minutes, l'équipe en tête convertit ${pct("fr", bucket3k.wins, bucket3k.games)} des parties ; au-delà de +5 000 d'or, le taux de victoire atteint ${pct("fr", bucket5k.wins, bucket5k.games)} (seulement ${pct("fr", bucket5k.games - bucket5k.wins, bucket5k.games)} de remontées).`
                    : ""}
                </p>
                <GoldAt15Table locale="fr" data={data} />
              </>
            ) : (
              <MissingNotice locale="fr" />
            )}
            <p className="text-xs text-muted">
              Méthode : l&apos;instantané à 15 minutes exige que la durée réelle du match et la dernière trame de la
              chronologie atteignent 15:00, avec une tolérance de 30 secondes sur l&apos;horodatage de la trame. Chaque
              partie non nulle est comptée une seule fois, du point de vue de l&apos;équipe en tête à 15:00
              {data && data.goldAt15.tiedGames > 0
                ? ` (${int("fr", data.goldAt15.tiedGames)} égalité${data.goldAt15.tiedGames > 1 ? "s" : ""} exacte${data.goldAt15.tiedGames > 1 ? "s" : ""} à 0 d'or écartée${data.goldAt15.tiedGames > 1 ? "s" : ""})`
                : ""}
              .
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
                  Tous les premiers objectifs ne pèsent pas le même poids. Le first blood et le premier dragon tournent
                  autour de 60 % de victoires : ils traduisent souvent une bonne entame sans sceller la partie. La
                  première tourelle crée un vrai décrochage, puis le premier baron Nashor reste le principal verrou de
                  fin de partie.
                </p>
                <FirstObjectivesTable locale="fr" data={data} />
              </>
            ) : (
              <MissingNotice locale="fr" />
            )}
            <p className="text-xs text-muted">
              Méthode : indicateurs de fin de partie Riot (<code>first_blood</code>, <code>first_dragon</code>,{" "}
              <code>first_herald</code>, <code>first_tower</code>, <code>first_baron</code>). Chaque ligne ne compte que
              les parties où l&apos;objectif existait et a été pris : le héraut débute au patch 5.22, et les parties
              finies sans baron ne figurent pas au dénominateur du premier baron.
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
        label: "Couverture Riot JSON et limites",
        body: (
          <>
            {data ? (
              <>
                <p>
                  Les résultats et les drafts couvrent l&apos;ensemble des {int("fr", data.totalGames)} parties
                  compétitives, mais les statistiques in-game (or à 15 min, dragons élémentaires, âmes, premiers
                  objectifs) reposent uniquement sur les{" "}
                  <strong>{int("fr", data.totalIngameGames)} fichiers JSON Riot</strong> hébergés par Leaguepedia. Deux
                  trous structurels expliquent presque tous les manques :
                </p>
                <ul className="list-disc space-y-2 pl-5 marker:text-muted">
                  <li>
                    <strong>Aucun fichier Riot en LPL ({int("fr", data.coverage.lplGames)} parties).</strong> Leaguepedia
                    n&apos;héberge aucun JSON de match pour la ligue chinoise, et Farsight n&apos;agrège volontairement
                    ni Oracle&apos;s Elixir ni les flux en direct. Les parties de LPL entrent dans les stats de côté
                    bleu/rouge, jamais dans les sections in-game.
                  </li>
                  <li>
                    <strong>Les saisons avant 2016 ({int("fr", data.coverage.pre2016.ingame)} fichiers sur{" "}
                    {int("fr", data.coverage.pre2016.games)} parties).</strong> Aucun fichier Riot n&apos;existe entre
                    2011 et 2013. En 2014–2015, les fichiers match-v4 couvrent la moitié des matchs, mais sans dragons
                    élémentaires (patch 6.9) ni âmes (patch 9.23).
                  </li>
                  <li>
                    <strong>Depuis 2016 hors LPL :</strong> la couverture atteint{" "}
                    <strong>
                      {pct("fr", data.coverage.from2016NonLpl.ingame, data.coverage.from2016NonLpl.games)}
                    </strong>{" "}
                    ({int("fr", data.coverage.from2016NonLpl.ingame)} sur{" "}
                    {int("fr", data.coverage.from2016NonLpl.games)} parties).
                  </li>
                </ul>
                <CoverageTables locale="fr" data={data} />
              </>
            ) : (
              <>
                <MissingNotice locale="fr" />
                <ul className="list-disc space-y-2 pl-5 marker:text-muted">
                  <li>
                    <strong>LPL :</strong> Leaguepedia n&apos;héberge aucun fichier Riot JSON pour la LPL ; les
                    statistiques in-game sont donc absentes pour cette ligue.
                  </li>
                  <li>
                    <strong>Avant 2016 :</strong> aucun fichier Riot avant 2014, et couverture match-v4 partielle en
                    2014–2015 sans dragons élémentaires (patch 6.9) ni âmes (patch 9.23).
                  </li>
                </ul>
              </>
            )}
            <p>
              Données issues de <Ext href={LEAGUEPEDIA_URL}>Leaguepedia</Ext> (
              <Ext href={CC_BY_SA_URL} rel="noreferrer license">
                CC BY-SA 3.0
              </Ext>
              ). Le détail des {LEAGUE_COUNT} compétitions est sur{" "}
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
  const topSoul = data?.dragons.souls[0];
  const bottomSoul = data?.dragons.souls[data.dragons.souls.length - 1];
  const bucket3k = data?.goldAt15.buckets.find((b) => b.key === "3000_3999");
  const bucket5k = data?.goldAt15.buckets.find((b) => b.key === "5000_plus");

  return {
    dated:
      data && released
        ? `Computed on ${released} across ${int("en", data.totalGames)} competitive games (${int("en", data.totalIngameGames)} with Riot game files).`
        : "Empirical study computed at build time from Farsight's Riot dataset.",
    sections: [
      {
        id: "methodology",
        label: "Scope and methodology",
        body: (
          <>
            {data ? <SummaryStrip locale="en" data={data} /> : <MissingNotice locale="en" />}
            <p>
              Every number on this page is computed at build time straight from Farsight&apos;s Postgres database,
              derived from <Ext href={LEAGUEPEDIA_URL}>Leaguepedia</Ext> (
              <Ext href={CC_BY_SA_URL} rel="noreferrer license">
                CC BY-SA 3.0
              </Ext>
              ) and the Riot match JSON files hosted on Leaguepedia. No estimates and no sampling.
            </p>
            <p>
              To stay consistent with Farsight&apos;s answers, every metric covers the official stages of the{" "}
              {LEAGUE_COUNT} scoped competitions (regular season, playoffs, play-in and main event)
              {data && data.qualifierGames > 0
                ? `: ${int("en", data.totalGames)} competitive games (${int("en", data.qualifierGames)} regional qualifier games excluded out of ${int("en", data.allDbGames)} total games in the database)`
                : ""}
              . Any field that cannot be measured for a game or patch stays <code>NULL</code> and is excluded from that
              denominator rather than treated as zero.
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
                  Across {int("en", data.side.overall.games)} decided competitive games ({data.yearMin}–{data.yearMax}),
                  blue side wins{" "}
                  <strong className="text-blue">{pct("en", data.side.overall.blueWins, data.side.overall.games)}</strong>{" "}
                  of games against{" "}
                  <strong className="text-red">{pct("en", data.side.overall.redWins, data.side.overall.games)}</strong>{" "}
                  for red side. First-pick priority and map geometry keep that tilt remarkably steady across every major
                  league, from Worlds down to LFL.
                </p>
                <SideTable locale="en" data={data} />
              </>
            ) : (
              <MissingNotice locale="en" />
            )}
            <p className="text-xs text-muted">
              Methodology: match outcomes from Leaguepedia scoreboards (every league, including LPL). Each league row
              reflects that league&apos;s official era (LCK from 2016, LEC and LCS from 2019; historical OGN Champions,
              EU LCS and NA LCS seasons are counted in the overall total).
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
                  {int("en", data.dragons.soulEligibleGames)} timeline-covered games, and goes on to win{" "}
                  <strong className="text-accent">
                    {pct("en", data.dragons.soulWins, data.dragons.soulGames)}
                  </strong>{" "}
                  of the time.
                  {topSoul && bottomSoul
                    ? ` Differences across elements are narrow: ${SOUL_NAMES.en[topSoul.kind]} leads at ${pct("en", topSoul.wins, topSoul.games)}, while ${SOUL_NAMES.en[bottomSoul.kind]} sits lowest at ${pct("en", bottomSoul.wins, bottomSoul.games)}.`
                    : ""}
                </p>
                <DragonSoulTable locale="en" data={data} />
                <p>
                  <strong>Elder Dragon</strong> is killed in {int("en", data.dragons.elder.games)} of{" "}
                  {int("en", data.dragons.elder.timelineGames)} timeline games since patch 6.9 (
                  {pct("en", data.dragons.elder.games, data.dragons.elder.timelineGames)}). The team that takes the
                  first Elder wins{" "}
                  <strong className="text-accent">
                    {pct("en", data.dragons.elder.firstWins, data.dragons.elder.games)}
                  </strong>{" "}
                  of those games. In {int("en", data.dragons.elder.bothSidesGames)} games both teams secured at least
                  one Elder; when only one side ever takes Elder ({int("en", data.dragons.elder.soleSideGames)} games),
                  that side wins{" "}
                  <strong>{pct("en", data.dragons.elder.soleSideWins, data.dragons.elder.soleSideGames)}</strong> of the
                  time.
                </p>
              </>
            ) : (
              <MissingNotice locale="en" />
            )}
            <p className="text-xs text-muted">
              Methodology: dragon soul goes to the first team reaching four elemental dragons from patch 9.23 onward
              (Riot <code>DRAGON_SOUL_GIVEN</code> event or timeline dragon count). Games where a soul was earned
              without an element recorded stay in “All dragon souls” and are excluded from per-element rows.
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
                  Across {int("en", data.goldAt15.games)} games reaching 15:00 with a Riot timeline, every additional
                  1,000 gold lead sharply raises win probability.
                  {bucket3k && bucket5k
                    ? ` Teams up +3,000 to +3,999 gold at 15 minutes convert ${pct("en", bucket3k.wins, bucket3k.games)} of games; past +5,000 gold, win rate reaches ${pct("en", bucket5k.wins, bucket5k.games)} (a ${pct("en", bucket5k.games - bucket5k.wins, bucket5k.games)} comeback rate).`
                    : ""}
                </p>
                <GoldAt15Table locale="en" data={data} />
              </>
            ) : (
              <MissingNotice locale="en" />
            )}
            <p className="text-xs text-muted">
              Methodology: a 15-minute snapshot requires both match duration and the timeline&apos;s final frame to
              reach 15:00, with a 30-second tolerance on frame timestamps. Every non-tied game is counted once from the
              leading team&apos;s perspective
              {data && data.goldAt15.tiedGames > 0
                ? ` (${int("en", data.goldAt15.tiedGames)} exact 0-gold tie${data.goldAt15.tiedGames === 1 ? "" : "s"} omitted)`
                : ""}
              .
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
                  Early objectives do not carry equal weight. First Blood and First Dragon sit near a 60% win rate: they
                  mark an active opening without deciding the match. First Tower creates a clear jump in win conversion,
                  and First Baron remains the strongest closing signal in the dataset.
                </p>
                <FirstObjectivesTable locale="en" data={data} />
              </>
            ) : (
              <MissingNotice locale="en" />
            )}
            <p className="text-xs text-muted">
              Methodology: Riot post-game flags (<code>first_blood</code>, <code>first_dragon</code>,{" "}
              <code>first_herald</code>, <code>first_tower</code>, <code>first_baron</code>). Each row counts only
              Riot-JSON games where the objective existed and was taken: Rift Herald starts in patch 5.22, and games
              that end without a Baron kill are excluded from the First Baron denominator.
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
        label: "Riot JSON coverage and gaps",
        body: (
          <>
            {data ? (
              <>
                <p>
                  Scoreboards and drafts cover all {int("en", data.totalGames)} competitive games, while in-game stats
                  (gold at 15 min, elemental dragons, souls, first objectives) come strictly from the{" "}
                  <strong>{int("en", data.totalIngameGames)} Riot match JSON files</strong> hosted on Leaguepedia. Two
                  structural gaps account for nearly every missing game:
                </p>
                <ul className="list-disc space-y-2 pl-5 marker:text-muted">
                  <li>
                    <strong>No Riot files for the LPL ({int("en", data.coverage.lplGames)} games).</strong> Leaguepedia
                    hosts zero Riot match files for the Chinese league, and Farsight deliberately does not merge
                    Oracle&apos;s Elixir or live ticker feeds. LPL matches count toward blue/red side win rates, never
                    toward in-game sections.
                  </li>
                  <li>
                    <strong>Pre-2016 seasons ({int("en", data.coverage.pre2016.ingame)} files out of{" "}
                    {int("en", data.coverage.pre2016.games)} games).</strong> No Riot files exist from 2011 to 2013. In
                    2014–2015, match-v4 files cover half the games, before elemental dragons (patch 6.9) or dragon souls
                    (patch 9.23) existed.
                  </li>
                  <li>
                    <strong>From 2016 onward outside the LPL:</strong> coverage reaches{" "}
                    <strong>
                      {pct("en", data.coverage.from2016NonLpl.ingame, data.coverage.from2016NonLpl.games)}
                    </strong>{" "}
                    ({int("en", data.coverage.from2016NonLpl.ingame)} of{" "}
                    {int("en", data.coverage.from2016NonLpl.games)} games).
                  </li>
                </ul>
                <CoverageTables locale="en" data={data} />
              </>
            ) : (
              <>
                <MissingNotice locale="en" />
                <ul className="list-disc space-y-2 pl-5 marker:text-muted">
                  <li>
                    <strong>LPL:</strong> Leaguepedia hosts no Riot JSON match files for the LPL, so in-game statistics
                    are absent for that league.
                  </li>
                  <li>
                    <strong>Pre-2016:</strong> no Riot files before 2014, and partial match-v4 coverage in 2014–2015
                    without elemental dragons (patch 6.9) or dragon souls (patch 9.23).
                  </li>
                </ul>
              </>
            )}
            <p>
              Data sourced from <Ext href={LEAGUEPEDIA_URL}>Leaguepedia</Ext> (
              <Ext href={CC_BY_SA_URL} rel="noreferrer license">
                CC BY-SA 3.0
              </Ext>
              ). The full {LEAGUE_COUNT}-competition breakdown is on{" "}
              <In href={`${PATHS.how.en}#data`}>How Farsight works</In>.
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
