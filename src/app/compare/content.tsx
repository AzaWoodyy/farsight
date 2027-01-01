import Link from "next/link";
import type { ReactNode } from "react";
import { MAX_ROWS } from "@/lib/agent/guard";
import { SQL_TIMEOUT_MS } from "@/lib/db/generated-query";
import { LEAGUES } from "@/lib/domain/leagues";
import { YEAR_MIN } from "@/lib/domain/years";
import { SITE } from "../brand/site";
import { type ContentSection, Ext } from "../content-page";
import { type Locale, PATHS } from "../i18n/locales";
import { questionPath } from "../question-link";
import { CC_BY_SA_URL, TEXT_LINK } from "../site-footer";

export const COMPARE_UPDATED = "2027-01-01";

const LEAGUE_COUNT = LEAGUES.length;
const SQL_TIMEOUT_S = SQL_TIMEOUT_MS / 1000;

const URLS = {
  leaguepedia: "https://lol.fandom.com",
  golgg: "https://gol.gg",
  oraclesElixir: "https://oracleselixir.com",
  dpm: "https://dpm.lol",
} as const;

export const COMPARE: Record<Locale, { title: string; description: string; trail: string; toc: string }> = {
  fr: {
    title: "Farsight face à Leaguepedia, gol.gg, Oracle's Elixir et DPM.lol",
    description:
      "Comparatif factuel des outils de stats LoL esport : Farsight, Leaguepedia, gol.gg, Oracle's Elixir et DPM.lol. Forces, limites et cas d'usage.",
    trail: "comparatif",
    toc: "Sommaire",
  },
  en: {
    title: "Farsight vs Leaguepedia, gol.gg, Oracle's Elixir and DPM.lol",
    description:
      "Factual comparison of LoL esports stat tools: Farsight, Leaguepedia, gol.gg, Oracle's Elixir and DPM.lol. Strengths, limits and when to use each.",
    trail: "compare",
    toc: "Contents",
  },
};

const TAG: Record<Locale, string> = { fr: "fr-FR", en: "en-GB" };

const updatedOn = (locale: Locale) =>
  new Intl.DateTimeFormat(TAG[locale], { dateStyle: "long", timeZone: "UTC" }).format(new Date(COMPARE_UPDATED));

function In({ href, children }: { href: string; children: ReactNode }) {
  return (
    <Link className={TEXT_LINK} href={href}>
      {children}
    </Link>
  );
}

function SubHeading({ children }: { children: ReactNode }) {
  return <h3 className="pt-3 font-semibold">{children}</h3>;
}

const CHIP =
  "press inline-flex min-h-11 items-center border border-dashed border-line px-3 text-left text-xs text-muted hover:border-accent hover:text-accent sm:pointer-fine:min-h-8";

function TryQuestions({ locale, questions }: { locale: Locale; questions: readonly string[] }) {
  return (
    <div className="flex flex-wrap gap-2 pt-1">
      {questions.map((question) => (
        <a key={question} href={questionPath(PATHS.home[locale], question)} rel="nofollow" className={CHIP}>
          {question}
        </a>
      ))}
    </div>
  );
}

type MatrixRow = {
  criterion: string;
  farsight: string;
  leaguepedia: string;
  golgg: string;
  oraclesElixir: string;
  dpm: string;
};

type MatrixLabels = {
  caption: string;
  criterion: string;
};

function ComparisonMatrix({ labels, rows }: { labels: MatrixLabels; rows: readonly MatrixRow[] }) {
  const cell = "border-b border-dashed border-line px-3 py-2 align-top";

  return (
    <div className="overflow-x-auto border border-line">
      <table className="w-full min-w-[720px] border-collapse text-left text-xs">
        <caption className="sr-only">{labels.caption}</caption>
        <thead className="border-b border-line text-muted">
          <tr>
            <th scope="col" className="px-3 py-2 font-normal uppercase tracking-wider">
              {labels.criterion}
            </th>
            <th scope="col" className="px-3 py-2 font-semibold text-accent uppercase tracking-wider">
              Farsight
            </th>
            <th scope="col" className="px-3 py-2 font-normal uppercase tracking-wider">
              Leaguepedia
            </th>
            <th scope="col" className="px-3 py-2 font-normal uppercase tracking-wider">
              gol.gg
            </th>
            <th scope="col" className="px-3 py-2 font-normal uppercase tracking-wider">
              Oracle&apos;s Elixir
            </th>
            <th scope="col" className="px-3 py-2 font-normal uppercase tracking-wider">
              DPM.lol
            </th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.criterion} className="last:[&>*]:border-b-0">
              <th scope="row" className={`${cell} font-semibold text-foreground`}>
                {row.criterion}
              </th>
              <td className={`${cell} font-medium`}>{row.farsight}</td>
              <td className={`${cell} text-muted`}>{row.leaguepedia}</td>
              <td className={`${cell} text-muted`}>{row.golgg}</td>
              <td className={`${cell} text-muted`}>{row.oraclesElixir}</td>
              <td className={`${cell} text-muted`}>{row.dpm}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

type UseCaseRow = {
  need: string;
  tool: string;
  reason: string;
};

function UseCaseTable({ caption, headers, rows }: { caption: string; headers: { need: string; tool: string; reason: string }; rows: readonly UseCaseRow[] }) {
  const cell = "border-b border-dashed border-line px-3 py-2 align-top";

  return (
    <div className="overflow-x-auto border border-line">
      <table className="w-full min-w-[540px] border-collapse text-left text-xs">
        <caption className="sr-only">{caption}</caption>
        <thead className="border-b border-line text-muted">
          <tr>
            <th scope="col" className="px-3 py-2 font-normal uppercase tracking-wider">
              {headers.need}
            </th>
            <th scope="col" className="px-3 py-2 font-normal uppercase tracking-wider">
              {headers.tool}
            </th>
            <th scope="col" className="px-3 py-2 font-normal uppercase tracking-wider">
              {headers.reason}
            </th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.need} className="last:[&>*]:border-b-0">
              <th scope="row" className={`${cell} font-normal text-foreground`}>
                {row.need}
              </th>
              <td className={`${cell} whitespace-nowrap font-semibold ${row.tool === "Farsight" ? "text-accent" : ""}`}>
                {row.tool}
              </td>
              <td className={`${cell} text-muted`}>{row.reason}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

type CompareContent = { dated: string; sections: ContentSection[] };

const TRY_FR = [
  "Résultats de Chovy à tous les Worlds",
  "Faker contre Chovy",
  "Stats d'Azir aux Worlds 2025",
  "Récap de la game 5 de la finale des Worlds 2024",
] as const;

const TRY_EN = [
  "Chovy's results at every Worlds",
  "Faker vs Chovy",
  "Azir stats at Worlds 2025",
  "Recap of game 5 of the Worlds 2024 final",
] as const;

function fr(): CompareContent {
  return {
    dated: `Dernière mise à jour : ${updatedOn("fr")}.`,
    sections: [
      {
        id: "apercu",
        label: "Vue d'ensemble",
        body: (
          <>
            <p>
              Ces cinq outils ne font pas le même travail. Leaguepedia est l&apos;encyclopédie source, gol.gg parcourt
              les matchs et les drafts par filtres, Oracle&apos;s Elixir publie des fichiers CSV prêts pour l&apos;analyse
              hors ligne, DPM.lol suit la SoloQ et les joueurs pros, et Farsight répond à des questions en français ou en
              anglais directement par SQL sur une base dérivée de Leaguepedia.
            </p>
            <p>
              Farsight est gratuit, sans compte pour la recherche, sans publicité et publié sous{" "}
              <Ext href={SITE.repo}>licence MIT</Ext>. Il couvre {LEAGUE_COUNT} ligues depuis {YEAR_MIN} (dont la LFL,
              la LFL Div 2, les EMEA Masters, First Stand et l&apos;Esports World Cup) avec des outils SQL déterministes,
              un Postgres en lecture seule et les fichiers de partie Riot. Il ne remplace pas les autres : il n&apos;a ni
              détail Riot pour la LPL, ni SoloQ, ni suivi en direct.
            </p>
            <ComparisonMatrix
              labels={{ caption: "Comparatif entre Farsight, Leaguepedia, gol.gg, Oracle's Elixir et DPM.lol", criterion: "Critère" }}
              rows={[
                {
                  criterion: "Usage principal",
                  farsight: "Questions en français ou anglais traduites en SQL avec sources Leaguepedia",
                  leaguepedia: "Wiki communautaire, pages de tournois, transferts et tables Cargo",
                  golgg: "Interface web par filtres : matchs, drafts, présence champions et stats",
                  oraclesElixir: "Fichiers CSV téléchargeables par saison pour Python, R ou tableur",
                  dpm: "Analytics SoloQ, builds, matchups et suivi des comptes pros",
                },
                {
                  criterion: "Accès et modèle",
                  farsight: "Gratuit, sans compte, sans pub, code MIT",
                  leaguepedia: "Gratuit, publicités Fandom, données CC BY-SA 3.0",
                  golgg: "Gratuit avec publicités et soutien Patreon",
                  oraclesElixir: "CSV gratuits, accès étendu via Patreon",
                  dpm: "Gratuit avec offre payante",
                },
                {
                  criterion: "Périmètre pro",
                  farsight: `${LEAGUE_COUNT} ligues depuis ${YEAR_MIN} (Worlds, MSI, First Stand, EWC, LCK, LPL, LEC, LCS, LFL, LFL D2, EMEA Masters…)`,
                  leaguepedia: "Le plus large : scènes majeures, ERL, ligues régionales et archives",
                  golgg: "Ligues majeures, tournois internationaux et ERL",
                  oraclesElixir: "Matchs pros structurés en CSV depuis 2014",
                  dpm: "Focus SoloQ + historique et suivi des joueurs pros",
                },
                {
                  criterion: "Détail in-game et timelines",
                  farsight: "Stats Riot JSON (@10/@15/@20, objectifs, âmes) et timelines minute par minute ; absent en LPL",
                  leaguepedia: "Héberge les fichiers Riot JSON et les tables Cargo brutes",
                  golgg: "Courbes d'or, drafts, dégâts et objectifs match par match",
                  oraclesElixir: "Colonnes in-game pré-calculées, y compris pour la LPL",
                  dpm: "Statistiques détaillées de parties classées et pro-builds",
                },
                {
                  criterion: "Vérifiabilité",
                  farsight: "Outils SQL typés + rôle Postgres lecture seule + liens Leaguepedia sur chaque réponse",
                  leaguepedia: "Source primaire communautaire (CC BY-SA 3.0)",
                  golgg: "Tableaux web figés, pas d'export SQL",
                  oraclesElixir: "Données brutes reproductibles dans tes propres scripts",
                  dpm: "Classements et fiches web orientés SoloQ",
                },
                {
                  criterion: "Limites assumées",
                  farsight: "Pas de détail Riot en LPL, pas de SoloQ, pas de direct (mise à jour quotidienne)",
                  leaguepedia: "Pas de recherche en langage naturel ni d'agrégation multi-saisons en un clic",
                  golgg: "Pas de requêtes en langage naturel ni d'export CSV massif",
                  oraclesElixir: "Pas de moteur de question directe dans le navigateur",
                  dpm: "Pas conçu comme archive SQL multi-saisons de l'esport",
                },
              ]}
            />
          </>
        ),
      },
      {
        id: "outils",
        label: "Outil par outil",
        body: (
          <>
            <SubHeading>Farsight</SubHeading>
            <p>
              Farsight sert à poser une question précise et obtenir un tableau vérifié en quelques secondes : parcours
              d&apos;un joueur sur plusieurs saisons, face-à-face, fiche champion, série BO5 ou courbe d&apos;or d&apos;une
              partie. Les questions courantes passent par des outils SQL écrits à la main ; les questions plus libres
              génèrent une unique requête <code>SELECT</code> en lecture seule sous un rôle Postgres restreint aux vues
              publiques, limitée à {MAX_ROWS} lignes et {SQL_TIMEOUT_S} secondes. Les détails techniques sont sur{" "}
              <In href={PATHS.how.fr}>Comment Farsight fonctionne</In>. Ses limites sont nettes : aucun fichier Riot en
              LPL (Leaguepedia n&apos;en héberge pas), pas de SoloQ et pas de direct pendant un match.
            </p>
            <SubHeading>Leaguepedia</SubHeading>
            <p>
              <Ext href={URLS.leaguepedia}>Leaguepedia</Ext> est la référence communautaire de l&apos;esport LoL, publiée
              sous licence{" "}
              <Ext href={CC_BY_SA_URL} rel="noreferrer license">
                CC BY-SA 3.0
              </Ext>
              . Farsight lui doit ses données. Si tu cherches un transfert, un format de tournoi, un calendrier ou une
              page officielle à vérifier, Leaguepedia est la source primaire. En revanche, croiser plusieurs saisons ou
              comparer deux joueurs demande soit de naviguer dans plusieurs pages, soit d&apos;écrire ses propres requêtes
              Cargo.
            </p>
            <SubHeading>gol.gg</SubHeading>
            <p>
              <Ext href={URLS.golgg}>gol.gg</Ext> est rapide et complet pour explorer une compétition à la souris :
              présence des champions, ordre des drafts, fiches de match et courbes d&apos;or. Il brille quand tu sais déjà
              quel tournoi ou quel match tu veux feuilleter. Il est moins adapté quand tu veux poser une question transversale
              (« Résultats de Chovy à tous les Worlds » ou un classement multi-saisons en français).
            </p>
            <SubHeading>Oracle&apos;s Elixir</SubHeading>
            <p>
              <Ext href={URLS.oraclesElixir}>Oracle&apos;s Elixir</Ext> est l&apos;outil de choix pour l&apos;analyse de
              données hors ligne. Ses fichiers CSV annuels sont propres, bien documentés et incluent des statistiques
              in-game de la LPL que les JSON Riot de Leaguepedia ne contiennent pas. Si tu écris des notebooks Python ou R,
              ou si tu as besoin des stats in-game LPL, c&apos;est la bonne porte. En contrepartie, il n&apos;est pas fait
              pour répondre en deux secondes à une question ponctuelle.
            </p>
            <SubHeading>DPM.lol</SubHeading>
            <p>
              <Ext href={URLS.dpm}>DPM.lol</Ext> vise un autre besoin : la SoloQ, le suivi en temps réel des joueurs pros
              sur le ladder, les builds actuels, les matchups et les classements par champion. Si tu veux savoir ce que
              joue un pro en SoloQ aujourd&apos;hui ou quel build fonctionne sur le patch en cours, DPM.lol répond à une
              question que Farsight ne couvre pas du tout.
            </p>
          </>
        ),
      },
      {
        id: "quand",
        label: "Quand utiliser quel outil",
        body: (
          <UseCaseTable
            caption="Quel outil de stats LoL choisir selon le besoin"
            headers={{ need: "Ton besoin", tool: "Outil adapté", reason: "Pourquoi" }}
            rows={[
              {
                need: "Obtenir un chiffre ou un duel multi-saisons en français ou anglais avec ses sources",
                tool: "Farsight",
                reason: "Question libre traduite en SQL déterministe ou encadré, réponse citée en quelques secondes.",
              },
              {
                need: "Vérifier un transfert, un format de compétition, un calendrier ou une archive régionale",
                tool: "Leaguepedia",
                reason: "Encyclopédie complète et source primaire maintenue par la communauté.",
              },
              {
                need: "Feuilleter les drafts, la méta d'un tournoi précis ou les fiches de matchs une par une",
                tool: "gol.gg",
                reason: "Navigation par filtres dédiée aux compétitions, aux champions et aux matchs.",
              },
              {
                need: "Construire un modèle statistique en Python/R ou analyser l'in-game de la LPL",
                tool: "Oracle's Elixir",
                reason: "Jeux de données CSV téléchargeables incluant les matchs LPL.",
              },
              {
                need: "Suivre les comptes SoloQ des pros, les bootcamps ou les builds du patch actuel",
                tool: "DPM.lol",
                reason: "Spécialisé sur la file classée, le ladder et les statistiques de patch.",
              },
              {
                need: "Lire la courbe d'or minute par minute d'une partie officielle (hors LPL)",
                tool: "Farsight",
                reason: "Timeline Riot complète et événements clés accessibles en une question.",
              },
            ]}
          />
        ),
      },
      {
        id: "essayer",
        label: "Essayer Farsight",
        body: (
          <>
            <p>
              Le plus simple pour juger est de lancer une question sur <In href={PATHS.home.fr}>l&apos;accueil</In> et
              d&apos;ouvrir le panneau « Voir comment j&apos;ai trouvé » sous la réponse :
            </p>
            <TryQuestions locale="fr" questions={TRY_FR} />
            <p>
              Pour voir ce que la base Riot mesure à grande échelle (côté bleu/rouge, âmes du dragon, avance d&apos;or à
              15 minutes), lis l&apos;<In href={PATHS.study.fr}>étude empirique</In>. Pour le détail des quatre étapes et
              la liste des {LEAGUE_COUNT} compétitions couvertes, voir{" "}
              <In href={PATHS.how.fr}>Comment Farsight fonctionne</In>.
            </p>
          </>
        ),
      },
    ],
  };
}

function en(): CompareContent {
  return {
    dated: `Last updated: ${updatedOn("en")}.`,
    sections: [
      {
        id: "overview",
        label: "Overview",
        body: (
          <>
            <p>
              These five tools do different jobs. Leaguepedia is the primary wiki encyclopedia, gol.gg lets you browse
              matches and drafts with filters, Oracle&apos;s Elixir publishes downloadable CSVs for offline analysis,
              DPM.lol tracks SoloQ and pro accounts, and Farsight answers plain French or English questions directly with
              SQL over a database derived from Leaguepedia.
            </p>
            <p>
              Farsight is free, needs no account for search, carries no ads and is published under the{" "}
              <Ext href={SITE.repo}>MIT license</Ext>. It covers {LEAGUE_COUNT} leagues since {YEAR_MIN} (including LFL,
              LFL Div 2, EMEA Masters, First Stand and the Esports World Cup) using deterministic SQL tools, a guarded
              read-only Postgres database and Riot match files. It does not replace the others: it has no LPL Riot in-game
              detail, no SoloQ and no live ticker.
            </p>
            <ComparisonMatrix
              labels={{ caption: "Comparison of Farsight, Leaguepedia, gol.gg, Oracle's Elixir and DPM.lol", criterion: "Criterion" }}
              rows={[
                {
                  criterion: "Core format",
                  farsight: "FR/EN natural-language questions turned into SQL with Leaguepedia citations",
                  leaguepedia: "Community wiki, tournament pages, transfers and Cargo tables",
                  golgg: "Filter-driven web UI for matches, drafts, champion presence and stats",
                  oraclesElixir: "Downloadable seasonal CSV datasets for Python, R or spreadsheets",
                  dpm: "SoloQ analytics, builds, matchups and pro account tracking",
                },
                {
                  criterion: "Access & model",
                  farsight: "Free, no account, ad-free, MIT open-source",
                  leaguepedia: "Free, Fandom ads, CC BY-SA 3.0 data",
                  golgg: "Free with ads and Patreon support",
                  oraclesElixir: "Free CSV downloads, extended access via Patreon",
                  dpm: "Free with paid tier",
                },
                {
                  criterion: "Pro scope",
                  farsight: `${LEAGUE_COUNT} leagues since ${YEAR_MIN} (Worlds, MSI, First Stand, EWC, LCK, LPL, LEC, LCS, LFL, LFL D2, EMEA Masters…)`,
                  leaguepedia: "Broadest coverage: tier 1, ERLs, regional and historical events",
                  golgg: "Major leagues, international tournaments and ERLs",
                  oraclesElixir: "Structured pro match CSVs since 2014",
                  dpm: "SoloQ focus plus pro player tracking and history",
                },
                {
                  criterion: "In-game & timelines",
                  farsight: "Riot JSON stats (@10/@15/@20, objectives, souls) and minute-by-minute timelines; no LPL Riot detail",
                  leaguepedia: "Hosts the raw Riot JSON files and Cargo tables",
                  golgg: "Match gold graphs, draft order, damage and objectives",
                  oraclesElixir: "Pre-computed in-game columns, including LPL matches",
                  dpm: "Detailed ranked match stats and current pro builds",
                },
                {
                  criterion: "Reproducibility",
                  farsight: "Typed SQL tools + read-only Postgres role + clickable Leaguepedia sources on every answer",
                  leaguepedia: "Community primary source (CC BY-SA 3.0)",
                  golgg: "Web stat views, no SQL export",
                  oraclesElixir: "Raw CSV files for reproducible offline scripts",
                  dpm: "Web leaderboards and SoloQ profiles",
                },
                {
                  criterion: "Clear limits",
                  farsight: "No LPL Riot detail, no SoloQ, no live ticker (daily database refresh)",
                  leaguepedia: "No natural-language query UI or one-click multi-season rollups",
                  golgg: "No natural-language queries or bulk CSV export",
                  oraclesElixir: "No interactive natural-language query UI",
                  dpm: "Not built as an ad-hoc multi-season esports SQL archive",
                },
              ]}
            />
          </>
        ),
      },
      {
        id: "tools",
        label: "Tool by tool",
        body: (
          <>
            <SubHeading>Farsight</SubHeading>
            <p>
              Farsight is built for asking a direct question and getting a sourced table in seconds: a player&apos;s
              cross-season record, a head-to-head, a champion profile, a best-of series or a game&apos;s gold curve. Common
              questions run hand-written typed SQL; open-ended ones generate a single read-only <code>SELECT</code> under a
              Postgres role restricted to public views, capped at {MAX_ROWS} rows and {SQL_TIMEOUT_S} seconds. Full details
              are on <In href={PATHS.how.en}>How Farsight works</In>. Its boundaries are explicit: no Riot JSON files for
              the LPL (Leaguepedia hosts none), no SoloQ and no live match ticker.
            </p>
            <SubHeading>Leaguepedia</SubHeading>
            <p>
              <Ext href={URLS.leaguepedia}>Leaguepedia</Ext> is the community encyclopedia of LoL esports, published under{" "}
              <Ext href={CC_BY_SA_URL} rel="noreferrer license">
                CC BY-SA 3.0
              </Ext>
              . Farsight&apos;s database exists because of it. For transfers, tournament formats, schedules, rosters and
              primary-source verification, Leaguepedia is unmatched. Aggregating across seasons or comparing two players
              takes more steps unless you write Cargo queries yourself.
            </p>
            <SubHeading>gol.gg</SubHeading>
            <p>
              <Ext href={URLS.golgg}>gol.gg</Ext> is fast and thorough when browsing a tournament by hand: champion
              presence tables, draft order, match scoreboards and gold graphs. It shines when you already know which event
              or game you want to inspect. It is less direct when you want to ask cross-era questions in plain French or
              English.
            </p>
            <SubHeading>Oracle&apos;s Elixir</SubHeading>
            <p>
              <Ext href={URLS.oraclesElixir}>Oracle&apos;s Elixir</Ext> is the standard for offline data work. Its seasonal
              CSV files are clean, well documented and include LPL in-game statistics that Leaguepedia&apos;s Riot JSON
              files do not cover. If you build Python or R notebooks, or need LPL early-game numbers, download its CSVs. It
              is not built for instant question-and-answer lookup in the browser.
            </p>
            <SubHeading>DPM.lol</SubHeading>
            <p>
              <Ext href={URLS.dpm}>DPM.lol</Ext> serves a different job: ranked SoloQ, tracking pro accounts on the ladder,
              live builds, matchups and current-patch champion stats. If you want to see what a pro is practicing in SoloQ
              today or which build wins on the live patch, DPM.lol covers ground Farsight does not touch.
            </p>
          </>
        ),
      },
      {
        id: "when",
        label: "When to use which tool",
        body: (
          <UseCaseTable
            caption="When to use Farsight, Leaguepedia, gol.gg, Oracle's Elixir or DPM.lol"
            headers={{ need: "What you need", tool: "Best fit", reason: "Why" }}
            rows={[
              {
                need: "A fast multi-season stat or head-to-head in plain English or French with citations",
                tool: "Farsight",
                reason: "Deterministic SQL tools or guarded read-only Postgres, with clickable Leaguepedia sources.",
              },
              {
                need: "Transfer history, tournament format, schedule or primary-source verification",
                tool: "Leaguepedia",
                reason: "Most complete community encyclopedia and source of record.",
              },
              {
                need: "Browse a specific tournament's drafts, champion meta or individual match pages",
                tool: "gol.gg",
                reason: "Dedicated filter UI built for tournament and match browsing.",
              },
              {
                need: "Custom statistical models in Python/R or LPL early-game CSV analysis",
                tool: "Oracle's Elixir",
                reason: "Clean downloadable CSVs covering pro games including LPL in-game columns.",
              },
              {
                need: "Track pro SoloQ accounts, bootcamps, ladder ranks or current-patch builds",
                tool: "DPM.lol",
                reason: "Built specifically around ranked SoloQ and live pro account analytics.",
              },
              {
                need: "Inspect an official game's minute-by-minute gold curve and events (outside LPL)",
                tool: "Farsight",
                reason: "Full Riot timeline and event log returned from one question.",
              },
            ]}
          />
        ),
      },
      {
        id: "try",
        label: "Try Farsight",
        body: (
          <>
            <p>
              The quickest way to judge is to run a question on <In href={PATHS.home.en}>the home page</In> and open
              “See how I found it” under the answer:
            </p>
            <TryQuestions locale="en" questions={TRY_EN} />
            <p>
              To see what Farsight&apos;s Riot dataset shows at scale (blue vs red side, dragon souls, gold leads at 15
              minutes), read the <In href={PATHS.study.en}>empirical study</In>. For the four-step pipeline and the full
              list of {LEAGUE_COUNT} covered competitions, see <In href={PATHS.how.en}>How Farsight works</In>.
            </p>
          </>
        ),
      },
    ],
  };
}

const CONTENT: Record<Locale, () => CompareContent> = { fr, en };

export const compareContent = (locale: Locale) => CONTENT[locale]();
