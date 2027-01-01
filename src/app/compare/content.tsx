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
      "Comparatif factuel des outils de stats LoL esport : Farsight, Leaguepedia, gol.gg, Oracle's Elixir et DPM.lol, avec leurs forces et leurs limites.",
    trail: "comparatif",
    toc: "Sommaire",
  },
  en: {
    title: "Farsight vs Leaguepedia, gol.gg, Oracle's Elixir and DPM.lol",
    description:
      "Factual comparison of LoL esports stat tools: Farsight, Leaguepedia, gol.gg, Oracle's Elixir and DPM.lol, with strengths, limits and use cases.",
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
    dated: `Dernière mise à jour le ${updatedOn("fr")}.`,
    sections: [
      {
        id: "apercu",
        label: "Vue d'ensemble",
        body: (
          <>
            <p>
              Ces cinq outils répondent à des usages différents. Leaguepedia tient l&apos;encyclopédie source, gol.gg
              classe les matchs et les drafts par filtres, Oracle&apos;s Elixir publie des fichiers CSV pour
              l&apos;analyse hors ligne, et DPM.lol associe suivi SoloQ et statistiques de joueurs pros. Farsight répond
              directement à une question posée en français ou en anglais, par une requête SQL sur une base dérivée de
              Leaguepedia.
            </p>
            <p>
              Farsight est gratuit, sans publicité, sans compte pour la recherche et publié sous{" "}
              <Ext href={SITE.repo}>licence MIT</Ext>. Sa base couvre {LEAGUE_COUNT} ligues depuis {YEAR_MIN}, dont la
              LFL, la LFL Div 2, les EMEA Masters, First Stand et l&apos;Esports World Cup. Les réponses viennent
              d&apos;outils SQL déterministes, d&apos;une base Postgres en lecture seule et des fichiers Riot hébergés
              sur Leaguepedia. Farsight ne remplace pas les autres sites. Il n&apos;a pas de fichiers Riot pour la LPL,
              il ne suit pas la SoloQ et il n&apos;affiche pas les matchs en direct.
            </p>
            <ComparisonMatrix
              labels={{ caption: "Comparatif entre Farsight, Leaguepedia, gol.gg, Oracle's Elixir et DPM.lol", criterion: "Critère" }}
              rows={[
                {
                  criterion: "Usage principal",
                  farsight: "Questions en français ou en anglais traduites en SQL avec sources Leaguepedia.",
                  leaguepedia: "Wiki communautaire, pages de tournois, transferts et tables Cargo.",
                  golgg: "Navigation web par filtres sur les matchs, les drafts et la présence des champions.",
                  oraclesElixir: "Fichiers CSV téléchargeables par saison pour Python, R ou tableur.",
                  dpm: "Suivi SoloQ des comptes pros, classements par ligue, builds et notes pro.",
                },
                {
                  criterion: "Accès et tarif",
                  farsight: "Gratuit, sans compte, sans publicité, code MIT.",
                  leaguepedia: "Gratuit avec publicités Fandom, données CC BY-SA 3.0.",
                  golgg: "Gratuit avec publicités. Patreon retire les publicités et ouvre des filtres avancés.",
                  oraclesElixir: "Fichiers CSV gratuits, accès étendu via Patreon.",
                  dpm: "Gratuit avec offre payante.",
                },
                {
                  criterion: "Périmètre pro",
                  farsight: `${LEAGUE_COUNT} ligues depuis ${YEAR_MIN}, dont Worlds, MSI, First Stand, EWC, LCK, LPL, LEC, LCS, LFL, LFL D2 et EMEA Masters.`,
                  leaguepedia: "Le plus large, des tournois mondiaux aux ligues régionales et archives.",
                  golgg: "Ligues majeures, tournois internationaux et ligues régionales européennes.",
                  oraclesElixir: "Matchs professionnels structurés en CSV depuis 2014.",
                  dpm: "Suivi SoloQ et pages de joueurs et d'équipes sur les ligues majeures.",
                },
                {
                  criterion: "Stats en partie et chronologies",
                  farsight: "Fichiers Riot à 10, 15 et 20 minutes, objectifs, âmes et chronologie par minute. Absent en LPL.",
                  leaguepedia: "Héberge les fichiers Riot bruts et les tables Cargo.",
                  golgg: "Courbes d'or, ordre des drafts, dégâts et objectifs match par match.",
                  oraclesElixir: "Colonnes en partie pré-calculées, y compris sur la LPL selon les splits.",
                  dpm: "Statistiques de parties classées, builds pros et classements algorithmiques.",
                },
                {
                  criterion: "Vérifiabilité",
                  farsight: "Outils SQL typés, rôle Postgres en lecture seule et liens Leaguepedia sous chaque réponse.",
                  leaguepedia: "Source primaire maintenue par la communauté sous licence CC BY-SA 3.0.",
                  golgg: "Tableaux web consultables en ligne, sans export SQL.",
                  oraclesElixir: "Fichiers CSV bruts réutilisables dans tes propres scripts.",
                  dpm: "Fiches web, classements et notes propres à la plateforme.",
                },
                {
                  criterion: "Limites connues",
                  farsight: "Aucun fichier Riot en LPL, pas de SoloQ et mise à jour quotidienne plutôt qu'en direct.",
                  leaguepedia: "Pas de recherche en langage naturel ni d'agrégation multi-saisons en un clic.",
                  golgg: "Pas de questions en langage naturel ni d'export CSV massif.",
                  oraclesElixir: "Pas de moteur de question directe dans le navigateur.",
                  dpm: "Pas conçu comme archive SQL pour interroger 15 ans de matchs pros.",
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
              Farsight répond en quelques secondes à une question précise par un tableau vérifié. Tu peux demander le
              parcours d&apos;un joueur sur plusieurs saisons, un face-à-face, la fiche d&apos;un champion, une série en
              BO5 ou la courbe d&apos;or d&apos;une partie. Les questions courantes tournent sur des requêtes SQL écrites
              à la main. Les questions plus libres génèrent une seule requête <code>SELECT</code> en lecture seule sous un
              rôle Postgres restreint aux vues publiques, limitée à {MAX_ROWS} lignes et à {SQL_TIMEOUT_S} secondes. Le
              fonctionnement complet est décrit sur <In href={PATHS.how.fr}>Comment Farsight fonctionne</In>. Farsight ne
              couvre pas tout. Leaguepedia n&apos;héberge aucun fichier Riot pour la LPL, la base ne suit pas la SoloQ et
              les nouvelles parties arrivent une fois par jour, pas en direct.
            </p>
            <SubHeading>Leaguepedia</SubHeading>
            <p>
              <Ext href={URLS.leaguepedia}>Leaguepedia</Ext> est l&apos;encyclopédie communautaire de l&apos;esport LoL,
              publiée sous licence{" "}
              <Ext href={CC_BY_SA_URL} rel="noreferrer license">
                CC BY-SA 3.0
              </Ext>
              . Farsight tire ses données de ce travail. Pour vérifier un transfert, un format de tournoi, un calendrier
              ou une page officielle, Leaguepedia reste la source primaire. Croiser plusieurs saisons ou comparer deux
              joueurs demande en revanche de parcourir plusieurs pages ou d&apos;écrire soi-même des requêtes Cargo.
            </p>
            <SubHeading>gol.gg</SubHeading>
            <p>
              <Ext href={URLS.golgg}>gol.gg</Ext> permet de parcourir une compétition par filtres, avec la présence des
              champions, l&apos;ordre des drafts, les fiches de match et les courbes d&apos;or. Un soutien sur Patreon
              retire les publicités et ajoute des vues comme la comparaison d&apos;équipes ou la recherche de parties.
              C&apos;est le bon choix quand tu sais déjà quel tournoi ou quel match tu veux consulter. L&apos;outil est
              moins direct quand tu veux poser une question transversale en français, comme le bilan de Chovy à tous les
              Worlds.
            </p>
            <SubHeading>Oracle&apos;s Elixir</SubHeading>
            <p>
              <Ext href={URLS.oraclesElixir}>Oracle&apos;s Elixir</Ext> convient aux analyses hors ligne. Le site publie
              des fichiers CSV annuels documentés qui couvrent aussi les statistiques en partie de la LPL lorsque les flux
              amont les fournissent. Si tu écris des scripts Python ou R, ou si tu as besoin des données en partie de la
              LPL, c&apos;est l&apos;outil adapté. Il n&apos;est en revanche pas conçu pour répondre en deux secondes à
              une question ponctuelle dans le navigateur.
            </p>
            <SubHeading>DPM.lol</SubHeading>
            <p>
              <Ext href={URLS.dpm}>DPM.lol</Ext> associe le suivi SoloQ des joueurs pros, les classements Challenger et
              d&apos;équipes, les builds du patch en cours et des notes pro calculées par la plateforme. Si tu veux voir
              ce qu&apos;un joueur travaille en SoloQ aujourd&apos;hui ou quel build gagne sur le patch actuel, DPM.lol
              répond à des questions que Farsight ne traite pas.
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
                need: "Obtenir un chiffre ou un duel multi-saisons en français ou en anglais avec ses sources",
                tool: "Farsight",
                reason: "Question libre traduite en SQL déterministe ou encadré, avec liens Leaguepedia.",
              },
              {
                need: "Vérifier un transfert, un format de compétition, un calendrier ou une archive régionale",
                tool: "Leaguepedia",
                reason: "Encyclopédie communautaire complète et source primaire.",
              },
              {
                need: "Feuilleter les drafts, la méta d'un tournoi précis ou les fiches de matchs une par une",
                tool: "gol.gg",
                reason: "Navigation par filtres dédiée aux compétitions, aux champions et aux matchs.",
              },
              {
                need: "Construire un modèle statistique en Python ou R, ou analyser les données en partie de la LPL",
                tool: "Oracle's Elixir",
                reason: "Fichiers CSV téléchargeables qui incluent les colonnes en partie de la LPL.",
              },
              {
                need: "Suivre les comptes SoloQ des pros, les bootcamps ou les builds du patch actuel",
                tool: "DPM.lol",
                reason: "Suivi multi-comptes en file classée, classements d'équipes et builds du patch.",
              },
              {
                need: "Lire la courbe d'or minute par minute d'une partie officielle hors LPL",
                tool: "Farsight",
                reason: "Chronologie Riot complète et événements clés accessibles en une question.",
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
              Le plus direct est de poser une question sur <In href={PATHS.home.fr}>l&apos;accueil</In>, puis d&apos;ouvrir
              le panneau « Voir comment j&apos;ai trouvé » sous la réponse.
            </p>
            <TryQuestions locale="fr" questions={TRY_FR} />
            <p>
              Pour consulter les chiffres mesurés sur l&apos;ensemble des fichiers Riot, lis l&apos;
              <In href={PATHS.study.fr}>étude empirique</In>. Pour le détail des quatre étapes et la liste des{" "}
              {LEAGUE_COUNT} compétitions couvertes, voir <In href={PATHS.how.fr}>Comment Farsight fonctionne</In>.
            </p>
          </>
        ),
      },
    ],
  };
}

function en(): CompareContent {
  return {
    dated: `Last updated ${updatedOn("en")}.`,
    sections: [
      {
        id: "overview",
        label: "Overview",
        body: (
          <>
            <p>
              These five tools do different jobs. Leaguepedia maintains the source wiki, gol.gg lets you browse matches
              and drafts through filters, Oracle&apos;s Elixir publishes CSV files for offline analysis, and DPM.lol
              combines SoloQ pro tracking with live analytics. Farsight answers questions written in French or English
              directly with SQL over a database derived from Leaguepedia.
            </p>
            <p>
              Farsight is free, carries no ads, requires no account for search and is open-source under the{" "}
              <Ext href={SITE.repo}>MIT license</Ext>. Its database covers {LEAGUE_COUNT} leagues since {YEAR_MIN},
              including LFL, LFL Div 2, EMEA Masters, First Stand and the Esports World Cup. Answers come from
              deterministic SQL tools, a guarded read-only Postgres database and the Riot match files hosted on
              Leaguepedia. Farsight does not replace the other sites. It has no Riot match files for the LPL, it does not
              track SoloQ and it does not run a live ticker.
            </p>
            <ComparisonMatrix
              labels={{ caption: "Comparison of Farsight, Leaguepedia, gol.gg, Oracle's Elixir and DPM.lol", criterion: "Criterion" }}
              rows={[
                {
                  criterion: "Core format",
                  farsight: "Questions in French or English turned into SQL with Leaguepedia citations.",
                  leaguepedia: "Community wiki with tournament pages, transfers and Cargo tables.",
                  golgg: "Filter-driven web tables for matches, drafts and champion presence.",
                  oraclesElixir: "Downloadable seasonal CSV datasets for Python, R or spreadsheets.",
                  dpm: "Pro SoloQ account tracking, regional and team leaderboards, builds and pro ratings.",
                },
                {
                  criterion: "Access and pricing",
                  farsight: "Free, no account, ad-free, MIT license.",
                  leaguepedia: "Free with Fandom ads, CC BY-SA 3.0 data.",
                  golgg: "Free with ads. Patreon removes ads and unlocks extra views.",
                  oraclesElixir: "Free CSV downloads, extended access via Patreon.",
                  dpm: "Free with a paid tier.",
                },
                {
                  criterion: "Pro scope",
                  farsight: `${LEAGUE_COUNT} leagues since ${YEAR_MIN}, including Worlds, MSI, First Stand, EWC, LCK, LPL, LEC, LCS, LFL, LFL D2 and EMEA Masters.`,
                  leaguepedia: "Broadest archive across tier-1, regional and historical events.",
                  golgg: "Major leagues, international tournaments and European regional leagues.",
                  oraclesElixir: "Structured pro match CSV files since 2014.",
                  dpm: "SoloQ tracking alongside pro player and team pages for major leagues.",
                },
                {
                  criterion: "In-game stats and timelines",
                  farsight: "Riot match files at 10, 15 and 20 minutes, objectives, souls and minute-by-minute timelines. Absent for LPL.",
                  leaguepedia: "Hosts the raw Riot match files and Cargo tables.",
                  golgg: "Match gold graphs, draft order, damage and objectives.",
                  oraclesElixir: "Pre-computed in-game columns, including LPL splits when upstream feeds exist.",
                  dpm: "Ranked match stats, current pro builds and algorithmic ratings.",
                },
                {
                  criterion: "Reproducibility",
                  farsight: "Typed SQL tools, read-only Postgres role and clickable Leaguepedia sources under every answer.",
                  leaguepedia: "Community primary source under CC BY-SA 3.0.",
                  golgg: "Web stat tables, no SQL export.",
                  oraclesElixir: "Raw CSV files for reproducible offline scripts.",
                  dpm: "Web profiles, leaderboards and platform-specific ratings.",
                },
                {
                  criterion: "Known limits",
                  farsight: "No Riot match files for the LPL, no SoloQ and daily updates instead of live scores.",
                  leaguepedia: "No natural-language query UI or one-click multi-season rollups.",
                  golgg: "No natural-language queries or bulk CSV export.",
                  oraclesElixir: "No interactive natural-language query box in the browser.",
                  dpm: "Not built as an ad-hoc SQL archive across 15 years of official matches.",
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
              Farsight returns a sourced table in seconds from a plain question. You can ask for a player&apos;s record
              across seasons, a head-to-head, a champion profile, a best-of series or a game&apos;s gold curve. Common
              questions run hand-written typed SQL. Open-ended ones generate a single read-only <code>SELECT</code> under
              a Postgres role restricted to public views, capped at {MAX_ROWS} rows and {SQL_TIMEOUT_S} seconds. Full
              details are on <In href={PATHS.how.en}>How Farsight works</In>. Farsight does not cover everything.
              Leaguepedia hosts no Riot match files for the LPL, the database holds no SoloQ games and new matches land
              once a day rather than live.
            </p>
            <SubHeading>Leaguepedia</SubHeading>
            <p>
              <Ext href={URLS.leaguepedia}>Leaguepedia</Ext> is the community encyclopedia of LoL esports, published under{" "}
              <Ext href={CC_BY_SA_URL} rel="noreferrer license">
                CC BY-SA 3.0
              </Ext>
              . Farsight&apos;s database comes directly from it. For transfers, tournament formats, schedules, rosters and
              primary-source checks, Leaguepedia is the primary record. Aggregating across seasons or comparing two
              players takes several pages unless you write Cargo queries yourself.
            </p>
            <SubHeading>gol.gg</SubHeading>
            <p>
              <Ext href={URLS.golgg}>gol.gg</Ext> lets you inspect a tournament through filters, with champion presence
              tables, draft order, match scoreboards and gold graphs. Patreon support removes ads and adds tools such as
              team comparisons and a game search engine. It works best when you already know which tournament or match you
              want to browse. It is less direct when you want to ask a cross-season question in plain English or French.
            </p>
            <SubHeading>Oracle&apos;s Elixir</SubHeading>
            <p>
              <Ext href={URLS.oraclesElixir}>Oracle&apos;s Elixir</Ext> fits offline data work. Its documented seasonal
              CSV files include LPL in-game statistics whenever upstream pipelines provide them. If you write Python or R
              scripts, or if you need LPL early-game numbers, download its CSV files. It is not built for quick
              question-and-answer lookups in the browser.
            </p>
            <SubHeading>DPM.lol</SubHeading>
            <p>
              <Ext href={URLS.dpm}>DPM.lol</Ext> pairs pro SoloQ account tracking with Challenger and team leaderboards,
              current-patch builds, matchups and algorithmic pro ratings. If you want to see what a pro is playing in
              SoloQ today or which build wins on the live patch, DPM.lol answers questions Farsight does not cover.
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
                need: "A fast multi-season stat or head-to-head in plain English or French with sources",
                tool: "Farsight",
                reason: "Deterministic SQL tools or guarded read-only Postgres, citing Leaguepedia pages.",
              },
              {
                need: "Transfer history, tournament format, schedule or primary-source verification",
                tool: "Leaguepedia",
                reason: "Most complete community encyclopedia and primary source.",
              },
              {
                need: "Browse a specific tournament's drafts, champion meta or individual match pages",
                tool: "gol.gg",
                reason: "Filter UI built for tournament and match browsing.",
              },
              {
                need: "Custom statistical models in Python or R, or LPL early-game CSV analysis",
                tool: "Oracle's Elixir",
                reason: "Downloadable CSV datasets covering pro games, including LPL in-game columns.",
              },
              {
                need: "Track pro SoloQ accounts, bootcamps, ladder ranks or current-patch builds",
                tool: "DPM.lol",
                reason: "Multi-account SoloQ tracking, team leaderboards and live patch builds.",
              },
              {
                need: "Inspect an official game's minute-by-minute gold curve and events outside the LPL",
                tool: "Farsight",
                reason: "Full Riot timeline and key events returned from one question.",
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
              The quickest check is to run a question on <In href={PATHS.home.en}>the home page</In> and open &quot;See
              how I found it&quot; under the answer.
            </p>
            <TryQuestions locale="en" questions={TRY_EN} />
            <p>
              To see what Farsight&apos;s Riot match files measure across seasons, read the{" "}
              <In href={PATHS.study.en}>empirical study</In>. For the four-step pipeline and the list of {LEAGUE_COUNT}{" "}
              covered competitions, see <In href={PATHS.how.en}>How Farsight works</In>.
            </p>
          </>
        ),
      },
    ],
  };
}

const CONTENT: Record<Locale, () => CompareContent> = { fr, en };

export const compareContent = (locale: Locale) => CONTENT[locale]();
