import { englishIn, frenchIn, frenchOf, LEAGUES, type LeagueName } from "@/lib/domain/leagues";
import type { Locale } from "@/lib/locale";

export type CompetitionGroup = "international" | "major" | "regional";

type RawCompetitionSpec = {
  readonly slug: string;
  readonly league: LeagueName;
  readonly short: string;
  readonly group: CompetitionGroup;
  readonly hasRiotData: boolean;
  readonly wikiPage: string;
  readonly name: Record<Locale, string>;
  readonly heading: Record<Locale, string>;
  readonly subtitle: Record<Locale, string>;
  readonly metaTitle: Record<Locale, string>;
  readonly metaDescription: Record<Locale, string>;
};

function familyMembers(league: LeagueName): readonly LeagueName[] {
  const entry = LEAGUES.find((l) => l.name === league);

  if (!entry?.family) return [league];

  return LEAGUES.flatMap((l) => (l.family === entry.family ? [l.name] : []));
}

const RAW_COMPETITIONS = [
  {
    slug: "worlds",
    league: "World Championship",
    short: "Worlds",
    group: "international",
    hasRiotData: true,
    wikiPage: "World Championship",
    name: { fr: "Worlds — Championnat du monde LoL", en: "Worlds — League of Legends World Championship" },
    heading: { fr: "Worlds LoL : palmarès, méta et records", en: "LoL Worlds: winners, meta and records" },
    subtitle: {
      fr: "Le championnat du monde annuel de League of Legends : palmarès, méta des champions, records et données Riot depuis 2011.",
      en: "The annual League of Legends World Championship: title history, champion meta, single-game records and Riot data since 2011.",
    },
    metaTitle: { fr: "Worlds LoL : palmarès, méta et records", en: "Worlds LoL: winners, meta and records" },
    metaDescription: {
      fr: "Palmarès des Worlds de League of Legends, champions les plus joués, records sur une partie, dragons et couverture des données depuis 2011.",
      en: "League of Legends World Championship winners, champion meta, single-game records, dragon stats and database coverage since 2011.",
    },
  },
  {
    slug: "msi",
    league: "Mid-Season Invitational",
    short: "MSI",
    group: "international",
    hasRiotData: true,
    wikiPage: "Mid-Season Invitational",
    name: { fr: "MSI — Mid-Season Invitational", en: "MSI — Mid-Season Invitational" },
    heading: { fr: "MSI LoL : palmarès, méta et records", en: "LoL MSI: winners, meta and records" },
    subtitle: {
      fr: "Le tournoi international de mi-saison réunissant les meilleures équipes de chaque région depuis 2015.",
      en: "The mid-season international tournament bringing together the top teams from every region since 2015.",
    },
    metaTitle: { fr: "MSI LoL : palmarès, méta et records", en: "MSI LoL: winners, meta and records" },
    metaDescription: {
      fr: "Palmarès du Mid-Season Invitational (MSI) LoL, méta des champions, records sur une partie, dragons et couverture depuis 2015.",
      en: "Mid-Season Invitational (MSI) LoL winners, champion meta, single-game records, dragon stats and database coverage since 2015.",
    },
  },
  {
    slug: "first-stand",
    league: "First Stand",
    short: "First Stand",
    group: "international",
    hasRiotData: true,
    wikiPage: "First Stand",
    name: { fr: "First Stand — Tournoi d'ouverture LoL", en: "First Stand — Opening international LoL" },
    heading: { fr: "First Stand LoL : palmarès, méta et records", en: "LoL First Stand: winners, meta and records" },
    subtitle: {
      fr: "Le premier tournoi international de la saison League of Legends, disputé depuis 2025.",
      en: "The opening international tournament of the League of Legends esports calendar, held since 2025.",
    },
    metaTitle: { fr: "First Stand LoL : palmarès, méta et records", en: "First Stand LoL: winners, meta and records" },
    metaDescription: {
      fr: "Palmarès du First Stand LoL, champions prioritaires, records sur une partie, dragons et statistiques de côtés depuis 2025.",
      en: "First Stand LoL winners, priority champions, single-game records, dragon souls and map side statistics since 2025.",
    },
  },
  {
    slug: "ewc",
    league: "Esports World Cup",
    short: "EWC",
    group: "international",
    hasRiotData: true,
    wikiPage: "Esports World Cup",
    name: { fr: "EWC — Esports World Cup LoL", en: "EWC — Esports World Cup LoL" },
    heading: { fr: "Esports World Cup LoL : palmarès, méta et records", en: "LoL Esports World Cup: winners, meta and records" },
    subtitle: {
      fr: "Le tournoi international estival de Riyad sur League of Legends : palmarès, méta, records et données Riot depuis 2024.",
      en: "The summer international League of Legends tournament in Riyadh: winners, meta, records and Riot data since 2024.",
    },
    metaTitle: { fr: "Esports World Cup LoL : palmarès et stats", en: "Esports World Cup LoL: winners and stats" },
    metaDescription: {
      fr: "Palmarès de l'Esports World Cup (EWC) LoL, méta champions, records sur une partie, dragons et couverture des données depuis 2024.",
      en: "Esports World Cup (EWC) LoL winners, champion meta, single-game records, dragon stats and database coverage since 2024.",
    },
  },
  {
    slug: "lck",
    league: "LoL Champions Korea",
    short: "LCK",
    group: "major",
    hasRiotData: true,
    wikiPage: "LCK",
    name: { fr: "LCK — Corée du Sud (inclut OGN Champions)", en: "LCK — Korea (includes OGN Champions)" },
    heading: { fr: "LCK (LoL Corée) : palmarès, méta et records", en: "LCK (Korean LoL): winners, meta and records" },
    subtitle: {
      fr: "La ligue majeure coréenne de League of Legends, incluant l'ère OGN The Champions (2012–2015) et la LCK depuis 2016.",
      en: "Korea's premier League of Legends league, spanning both the OGN The Champions era (2012–2015) and LCK since 2016.",
    },
    metaTitle: { fr: "LCK LoL : palmarès, méta et records", en: "LCK LoL: winners, meta and records" },
    metaDescription: {
      fr: "Palmarès LCK et OGN Champions (LoL Corée), méta des champions, records sur une partie, dragons et couverture depuis 2012.",
      en: "LCK and OGN Champions (Korean LoL) winners, champion meta, single-game records, dragon stats and database coverage since 2012.",
    },
  },
  {
    slug: "lec",
    league: "LoL EMEA Championship",
    short: "LEC",
    group: "major",
    hasRiotData: true,
    wikiPage: "LEC",
    name: { fr: "LEC — Europe / EMEA (inclut EU LCS)", en: "LEC — Europe / EMEA (includes EU LCS)" },
    heading: { fr: "LEC (LoL Europe / EMEA) : palmarès, méta et records", en: "LEC (European LoL): winners, meta and records" },
    subtitle: {
      fr: "La ligue majeure européenne et EMEA de League of Legends, regroupant l'EU LCS (2013–2018) et le LEC depuis 2019.",
      en: "The premier European and EMEA League of Legends league, combining EU LCS (2013–2018) and LEC since 2019.",
    },
    metaTitle: { fr: "LEC LoL : palmarès, méta et records", en: "LEC LoL: winners, meta and records" },
    metaDescription: {
      fr: "Palmarès LEC et EU LCS (LoL Europe), méta des champions, records sur une partie, dragons et couverture depuis 2013.",
      en: "LEC and EU LCS (European LoL) winners, champion meta, single-game records, dragon stats and database coverage since 2013.",
    },
  },
  {
    slug: "lpl",
    league: "Tencent LoL Pro League",
    short: "LPL",
    group: "major",
    hasRiotData: false,
    wikiPage: "LPL",
    name: { fr: "LPL — Chine", en: "LPL — China" },
    heading: { fr: "LPL (LoL Chine) : palmarès, méta et records", en: "LPL (Chinese LoL): winners, meta and records" },
    subtitle: {
      fr: "La ligue majeure chinoise de League of Legends : résultats, drafts, palmarès et feuilles de match complets depuis 2013, sans fichiers Riot in-game.",
      en: "China's premier League of Legends league: full results, drafts, standings and scoreboards since 2013, without Riot in-game JSON files.",
    },
    metaTitle: { fr: "LPL LoL : palmarès, méta et records", en: "LPL LoL: winners, meta and records" },
    metaDescription: {
      fr: "Palmarès LPL (LoL Chine), champions les plus joués, records sur une partie, côtés bleu/rouge et limites des données Riot depuis 2013.",
      en: "LPL (Chinese LoL) winners, champion meta, single-game records, blue/red side split and Riot in-game data limits since 2013.",
    },
  },
  {
    slug: "lcs",
    league: "League of Legends Championship Series",
    short: "LCS",
    group: "major",
    hasRiotData: true,
    wikiPage: "LCS",
    name: { fr: "LCS — Amérique du Nord (inclut NA LCS)", en: "LCS — North America (includes NA LCS)" },
    heading: { fr: "LCS (LoL Amérique du Nord) : palmarès, méta et records", en: "LCS (North American LoL): winners, meta and records" },
    subtitle: {
      fr: "La ligue majeure nord-américaine de League of Legends, regroupant la NA LCS (2013–2018) et la LCS depuis 2019.",
      en: "North America's premier League of Legends league, spanning NA LCS (2013–2018) and LCS since 2019.",
    },
    metaTitle: { fr: "LCS LoL : palmarès, méta et records", en: "LCS LoL: winners, meta and records" },
    metaDescription: {
      fr: "Palmarès LCS et NA LCS (LoL Amérique du Nord), méta champions, records sur une partie, dragons et couverture depuis 2013.",
      en: "LCS and NA LCS (North American LoL) winners, champion meta, single-game records, dragon stats and database coverage since 2013.",
    },
  },
  {
    slug: "lfl",
    league: "La Ligue Française",
    short: "LFL",
    group: "regional",
    hasRiotData: true,
    wikiPage: "LFL",
    name: { fr: "LFL — La Ligue Française", en: "LFL — La Ligue Française" },
    heading: { fr: "LFL (La Ligue Française de LoL) : palmarès, méta et records", en: "LFL (French LoL): winners, meta and records" },
    subtitle: {
      fr: "La première division française de League of Legends : palmarès, méta des champions, records et données Riot depuis 2019.",
      en: "France's top national League of Legends league: title history, champion meta, single-game records and Riot data since 2019.",
    },
    metaTitle: { fr: "LFL LoL : palmarès, méta et records", en: "LFL LoL: winners, meta and records" },
    metaDescription: {
      fr: "Palmarès de la LFL (La Ligue Française de LoL), méta des champions, records sur une partie, dragons et couverture depuis 2019.",
      en: "LFL (La Ligue Française de LoL) winners, champion meta, single-game records, dragon stats and database coverage since 2019.",
    },
  },
  {
    slug: "emea-masters",
    league: "EMEA Masters",
    short: "EMEA Masters",
    group: "regional",
    hasRiotData: true,
    wikiPage: "EMEA Masters",
    name: { fr: "EMEA Masters (inclut EU Masters)", en: "EMEA Masters (includes EU Masters)" },
    heading: { fr: "EMEA Masters LoL : palmarès, méta et records", en: "LoL EMEA Masters: winners, meta and records" },
    subtitle: {
      fr: "La coupe internationale des ligues régionales EMEA de League of Legends, regroupant les EU Masters (2018–2022) et les EMEA Masters depuis 2023.",
      en: "The international cup of EMEA regional League of Legends leagues, combining EU Masters (2018–2022) and EMEA Masters since 2023.",
    },
    metaTitle: { fr: "EMEA Masters LoL : palmarès et stats", en: "EMEA Masters LoL: winners and stats" },
    metaDescription: {
      fr: "Palmarès EMEA Masters et EU Masters LoL, méta des champions, records sur une partie, dragons et couverture depuis 2018.",
      en: "EMEA Masters and EU Masters LoL winners, champion meta, single-game records, dragon stats and database coverage since 2018.",
    },
  },
] as const satisfies readonly RawCompetitionSpec[];

export type CompetitionSlug = (typeof RAW_COMPETITIONS)[number]["slug"];

export type CompetitionSpec = Omit<RawCompetitionSpec, "slug"> & {
  readonly slug: CompetitionSlug;
  readonly members: readonly LeagueName[];
};

export const COMPETITIONS: readonly CompetitionSpec[] = RAW_COMPETITIONS.map((item) => ({
  ...item,
  members: familyMembers(item.league),
}));

export const COMPETITION_SLUGS: readonly CompetitionSlug[] = COMPETITIONS.map((c) => c.slug);

const BY_SLUG = new Map<string, CompetitionSpec>(COMPETITIONS.map((c) => [c.slug, c]));

const BY_LEAGUE = new Map<string, CompetitionSpec>(
  COMPETITIONS.flatMap((c) => c.members.map((league) => [league, c] as const)),
);

export const competitionSpec = (slug: string): CompetitionSpec | undefined => BY_SLUG.get(slug);

export const competitionForLeague = (league: string): CompetitionSpec | undefined => BY_LEAGUE.get(league);

export const competitionPath = (locale: Locale, slug?: CompetitionSlug): string => {
  const base = locale === "fr" ? "/competitions" : "/en/competitions";

  return slug ? `${base}/${slug}` : base;
};

export const competitionPaths = (slug?: CompetitionSlug): Record<Locale, string> => ({
  fr: competitionPath("fr", slug),
  en: competitionPath("en", slug),
});

export const COMPETITION_INDEX_META: Record<Locale, { title: string; description: string; trail: string; heading: string; intro: string }> = {
  fr: {
    title: "Compétitions LoL : palmarès, méta et stats",
    description:
      "Palmarès, méta champions, records et couverture de la base Farsight pour 10 compétitions LoL : Worlds, MSI, LCK, LEC, LPL, LCS, LFL.",
    trail: "compétitions",
    heading: "Compétitions League of Legends",
    intro:
      "Dix repères calculés depuis la base Farsight (Leaguepedia et données Riot)\u00a0: palmarès, méta des champions, records sur une partie et couverture des matchs.",
  },
  en: {
    title: "LoL competitions: winners, meta and stats",
    description:
      "Winners, champion meta, single-game records and database coverage on Farsight across 10 LoL competitions: Worlds, MSI, LCK, LEC, LPL, LCS.",
    trail: "competitions",
    heading: "League of Legends competitions",
    intro:
      "Ten reference hubs built from Farsight's database (Leaguepedia and Riot game files): title history, champion meta, single-game records and match coverage.",
  },
};

export function curatedQuestions(spec: CompetitionSpec, season: number | null): Record<Locale, string[]> {
  const inFr = frenchIn(spec.short);
  const ofFr = frenchOf(spec.short);
  const inEn = englishIn(spec.short);
  const sinceFr = spec.members.length > 1 ? " depuis 2011" : "";
  const sinceEn = spec.members.length > 1 ? " since 2011" : "";
  const seasonFr = season ? ` ${season}` : sinceFr;
  const seasonEn = season ? ` ${season}` : sinceEn;

  const fifthFr = spec.hasRiotData
    ? `Âmes du dragon ${inFr}${sinceFr}`
    : `Équipes avec le meilleur winrate ${inFr}${seasonFr}`;

  const fifthEn = spec.hasRiotData
    ? `Dragon souls ${inEn}${sinceEn}`
    : `Best teams by win rate ${inEn}${seasonEn}`;

  return {
    fr: [
      `Palmarès ${ofFr}${sinceFr}`,
      `Champions les plus bannis ${inFr}${seasonFr}`,
      `Meilleurs joueurs au KDA ${inFr}${seasonFr}`,
      `Record de kills en une partie ${inFr}${sinceFr}`,
      fifthFr,
    ],
    en: [
      `${spec.short} winners${sinceEn}`,
      `Most banned champions ${inEn}${seasonEn}`,
      `Best players by KDA ${inEn}${seasonEn}`,
      `Most kills in a single game ${inEn}${sinceEn}`,
      fifthEn,
    ],
  };
}
