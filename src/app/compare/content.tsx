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

export const COMPARE_UPDATED = "2027-01-02";

const LEAGUE_COUNT = LEAGUES.length;
const SQL_TIMEOUT_S = SQL_TIMEOUT_MS / 1000;

const URLS = {
  leaguepedia: "https://lol.fandom.com",
  liquipedia: "https://liquipedia.net/leagueoflegends",
  golgg: "https://gol.gg",
  oraclesElixir: "https://oracleselixir.com",
  dpm: "https://dpm.lol",
  bo3: "https://bo3.gg/lol",
} as const;

export const COMPARE: Record<Locale, { title: string; description: string; trail: string; toc: string }> = {
  fr: {
    title: "Farsight face à gol.gg, Leaguepedia, Liquipedia et Oracle's Elixir",
    description:
      "Comparatif factuel des outils de stats LoL esport : Farsight, Leaguepedia, Liquipedia, gol.gg, Oracle's Elixir, DPM.lol et Bo3.gg.",
    trail: "comparatif",
    toc: "Sommaire",
  },
  en: {
    title: "Farsight vs gol.gg, Leaguepedia, Liquipedia and Oracle's Elixir",
    description:
      "Factual comparison of LoL esports stat tools: Farsight, Leaguepedia, Liquipedia, gol.gg, Oracle's Elixir, DPM.lol and Bo3.gg.",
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
  liquipedia: string;
  golgg: string;
  oraclesElixir: string;
  dpm: string;
  bo3: string;
};

type MatrixLabels = {
  caption: string;
  criterion: string;
};

function ComparisonMatrix({ labels, rows }: { labels: MatrixLabels; rows: readonly MatrixRow[] }) {
  const cell = "border-b border-dashed border-line px-3 py-2 align-top";

  return (
    <div className="overflow-x-auto border border-line">
      <table className="w-full min-w-[920px] border-collapse text-left text-xs">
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
              Liquipedia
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
            <th scope="col" className="px-3 py-2 font-normal uppercase tracking-wider">
              Bo3.gg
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
              <td className={`${cell} text-muted`}>{row.liquipedia}</td>
              <td className={`${cell} text-muted`}>{row.golgg}</td>
              <td className={`${cell} text-muted`}>{row.oraclesElixir}</td>
              <td className={`${cell} text-muted`}>{row.dpm}</td>
              <td className={`${cell} text-muted`}>{row.bo3}</td>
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
              Ces sept outils répondent à des usages différents. Leaguepedia et Liquipedia tiennent les encyclopédies
              de référence, gol.gg classe les matchs et les drafts par filtres, Oracle&apos;s Elixir combine tableaux
              web et fichiers CSV pour l&apos;analyse hors ligne, DPM.lol (qui intègre désormais DPM Esports, ex-rft.gg)
              associe suivi SoloQ et portail esport, et Bo3.gg suit les scores en direct et les calendriers. Farsight
              répond directement à une question posée en français ou en anglais par une requête SQL sur une base dérivée
              de Leaguepedia.
            </p>
            <p>
              Farsight est gratuit, sans publicité, sans compte pour la recherche et publié sous{" "}
              <Ext href={SITE.repo}>licence MIT</Ext>. Sa base couvre {LEAGUE_COUNT} ligues depuis {YEAR_MIN}, dont la
              LFL, la LFL Div 2, les EMEA Masters, First Stand et l&apos;Esports World Cup. Les questions courantes
              passent par des outils SQL écrits à la main, et un modèle de langage écrit une requête en lecture seule
              pour les autres. Farsight ne remplace pas les autres sites. Il n&apos;a pas de fichiers Riot pour la LPL,
              il ne suit pas la SoloQ et il n&apos;affiche pas les matchs en direct.
            </p>
            <ComparisonMatrix
              labels={{ caption: "Comparatif entre Farsight, Leaguepedia, Liquipedia, gol.gg, Oracle's Elixir, DPM.lol et Bo3.gg", criterion: "Critère" }}
              rows={[
                {
                  criterion: "Accès et tarif",
                  farsight: "Gratuit, sans compte, sans publicité, code MIT.",
                  leaguepedia: "Gratuit avec publicités Fandom, données CC BY-SA 3.0.",
                  liquipedia: "Gratuit, wiki communautaire CC BY-SA 3.0 soutenu par Team Liquid.",
                  golgg: "Gratuit avec publicités. Patreon retire les publicités et ouvre des vues avancées.",
                  oraclesElixir: "Tableaux web et fichiers CSV gratuits, soutien Patreon optionnel.",
                  dpm: "Gratuit avec offre payante.",
                  bo3: "Gratuit avec publicités.",
                },
                {
                  criterion: "Périmètre pro",
                  farsight: `${LEAGUE_COUNT} ligues depuis ${YEAR_MIN}, dont Worlds, MSI, First Stand, EWC, LCK, LPL, LEC, LCS, LFL, LFL Div 2 et EMEA Masters.`,
                  leaguepedia: "Le plus large, des tournois mondiaux aux ligues régionales et archives.",
                  liquipedia: "Tournois internationaux, ligues majeures, régionales, arbres et transferts.",
                  golgg: "Ligues majeures, tournois internationaux et ligues régionales d'Europe, d'Asie et des Amériques.",
                  oraclesElixir: "Matchs pros en tableaux web et CSV depuis 2014.",
                  dpm: "Suivi SoloQ des pros et portail DPM Esports (ligues majeures, joueurs, équipes, offseason).",
                  bo3: "Tournois majeurs et régionaux avec résultats, calendriers et suivi en direct.",
                },
                {
                  criterion: "Stats en partie et chronologies",
                  farsight: "Or, CS et XP à 10, 15 et 20 minutes, objectifs, âmes depuis le patch 9.23 et chronologie par minute issus des fichiers Riot depuis 2014, couverture partielle avant 2016 et aucun fichier en LPL.",
                  leaguepedia: "Héberge les fichiers Riot bruts et les tables Cargo.",
                  liquipedia: "Tableaux de tournois, picks/bans et bilans par événement.",
                  golgg: "Courbes d'or, ordre des drafts, dégâts et objectifs match par match.",
                  oraclesElixir: "Colonnes en partie pré-calculées. Complètes en LPL pour 2026, partielles ou absentes avant.",
                  dpm: "Statistiques SoloQ et matchs pros, builds, notes algorithmiques et fiches d'équipes.",
                  bo3: "Scores en direct, statistiques de matchs et fiches tournois.",
                },
                {
                  criterion: "Vérifiabilité",
                  farsight: "Requêtes SQL en lecture seule, écrites à la main ou par un modèle, avec liens Leaguepedia sous chaque réponse.",
                  leaguepedia: "Source primaire maintenue par la communauté sous licence CC BY-SA 3.0.",
                  liquipedia: "Wiki communautaire ouvert sous licence CC BY-SA 3.0.",
                  golgg: "Tableaux consultables en ligne.",
                  oraclesElixir: "Fichiers CSV bruts réutilisables dans tes propres scripts.",
                  dpm: "Fiches web, classements et notes propres à la plateforme.",
                  bo3: "Fiches de matchs et agrégats publiés par la plateforme.",
                },
                {
                  criterion: "Limites connues",
                  farsight: "Aucun fichier Riot en LPL, couverture partielle avant 2016, pas de SoloQ ni de direct. Une requête écrite par le modèle peut mal lire la question.",
                  leaguepedia: "Croiser plusieurs saisons demande plusieurs pages ou une requête Cargo.",
                  liquipedia: "Pas de recherche croisée libre sur l'historique multi-saisons ni de courbes d'or par minute.",
                  golgg: "Comparaison d'équipes et recherche de parties réservées aux abonnés Patreon.",
                  oraclesElixir: "Il faut un tableur ou un script pour exploiter les fichiers CSV.",
                  dpm: "Fiches centrées sur la navigation par entité, sans requête analytique libre multi-saisons.",
                  bo3: "Orienté suivi live et tournois récents plutôt qu'analyse historique depuis 2011.",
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
              Farsight répond à une question précise par un tableau, avec les pages Leaguepedia d&apos;où viennent les
              chiffres. Tu peux demander le parcours d&apos;un joueur sur plusieurs saisons, un face-à-face, la fiche
              d&apos;un champion, une série en BO5 ou la courbe d&apos;or d&apos;une partie. Les questions courantes
              tournent sur des requêtes SQL écrites à la main. Quand aucune de ces requêtes ne convient, un modèle de
              langage écrit une requête <code>SELECT</code>. Postgres l&apos;exécute en lecture seule, avec une limite de{" "}
              {MAX_ROWS} lignes et de {SQL_TIMEOUT_S} secondes. C&apos;est le chemin le moins sûr. Le détail complet est
              sur <In href={PATHS.how.fr}>Comment Farsight fonctionne</In>.
            </p>
            <SubHeading>Leaguepedia</SubHeading>
            <p>
              <Ext href={URLS.leaguepedia}>Leaguepedia</Ext> est l&apos;encyclopédie communautaire de l&apos;esport LoL,
              publiée sous licence{" "}
              <Ext href={CC_BY_SA_URL} rel="noreferrer license">
                CC BY-SA 3.0
              </Ext>
              . Farsight tire ses données de ce travail. Le wiki reste la source primaire pour les transferts, les
              formats de tournoi, les calendriers et les feuilles de match.
            </p>
            <SubHeading>Liquipedia</SubHeading>
            <p>
              <Ext href={URLS.liquipedia}>Liquipedia</Ext> est le wiki communautaire multi-esport de référence, publié
              sous licence{" "}
              <Ext href={CC_BY_SA_URL} rel="noreferrer license">
                CC BY-SA 3.0
              </Ext>
              . Ses arbres de tournois, calendriers, dotations et historiques de transferts sont très lisibles et mis à
              jour rapidement.
            </p>
            <SubHeading>gol.gg</SubHeading>
            <p>
              <Ext href={URLS.golgg}>gol.gg</Ext> permet de parcourir une compétition par filtres, avec la présence des
              champions, l&apos;ordre des drafts, les fiches de match et les courbes d&apos;or. Un soutien sur Patreon
              retire les publicités et ouvre des vues comme la comparaison d&apos;équipes ou la recherche de parties.
            </p>
            <SubHeading>Oracle&apos;s Elixir</SubHeading>
            <p>
              <Ext href={URLS.oraclesElixir}>Oracle&apos;s Elixir</Ext> propose des tableaux web par joueur et par équipe
              ainsi que des fichiers CSV annuels documentés pour l&apos;analyse hors ligne. Les colonnes en partie de la
              LPL y sont complètes pour 2026 et partielles ou absentes sur les saisons précédentes. Le soutien sur
              Patreon est optionnel.
            </p>
            <SubHeading>DPM.lol (DPM Esports)</SubHeading>
            <p>
              <Ext href={URLS.dpm}>DPM.lol</Ext> réunit le suivi SoloQ des joueurs pros, les classements Challenger, les
              builds du patch en cours et le portail DPM Esports (issu de la fusion avec rft.gg), avec fiches de matchs,
              d&apos;équipes, de joueurs et suivi de l&apos;offseason.
            </p>
            <SubHeading>Bo3.gg</SubHeading>
            <p>
              <Ext href={URLS.bo3}>Bo3.gg</Ext> couvre l&apos;actualité des tournois LoL avec scores en direct,
              calendriers, fiches de matchs et statistiques de compétitions récentes, dans une interface multilingue.
            </p>
          </>
        ),
      },
      {
        id: "alternatives",
        label: "Alternatives à gol.gg, Oracle's Elixir et Leaguepedia",
        body: (
          <>
            <SubHeading>Alternative à gol.gg</SubHeading>
            <p>
              Farsight complète ou remplace gol.gg quand tu veux une comparaison d&apos;équipes en tête-à-tête, un bilan
              de joueur sur plusieurs saisons ou une recherche de parties sans abonnement Patreon ni publicités, y
              compris sur la LFL et les EMEA Masters. Garde gol.gg pour feuilleter l&apos;ordre complet des drafts d&apos;un
              tournoi ou explorer des fiches de matchs par filtres.
            </p>
            <SubHeading>Alternative à Oracle&apos;s Elixir</SubHeading>
            <p>
              Farsight évite d&apos;ouvrir un CSV dans Python ou un tableur pour une question ponctuelle (or à 15 min,
              âmes du dragon, premiers objectifs, KDA par saison). Garde Oracle&apos;s Elixir dès que tu as besoin de
              télécharger les fichiers CSV bruts, de faire de la modélisation statistique ou d&apos;analyser les données
              en partie de la LPL 2026. Farsight n&apos;offre ni export CSV ni API publique.
            </p>
            <SubHeading>Alternative à Leaguepedia pour les stats</SubHeading>
            <p>
              Farsight s&apos;appuie directement sur les données de Leaguepedia et évite d&apos;écrire une requête Cargo
              ou d&apos;ouvrir dix pages pour agréger plusieurs saisons. Reviens sur Leaguepedia ou Liquipedia pour les
              transferts, les arbres de tournois, les calendriers et les fiches détaillées.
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
                reason: "Requêtes SQL en lecture seule, écrites à la main ou par un modèle, avec liens Leaguepedia.",
              },
              {
                need: "Vérifier un transfert, un arbre de tournoi, un format de compétition ou un calendrier",
                tool: "Leaguepedia / Liquipedia",
                reason: "Encyclopédies communautaires et sources primaires sur les brackets et les transferts.",
              },
              {
                need: "Suivre un match pro en direct ou le calendrier du jour",
                tool: "Bo3.gg",
                reason: "Suivi live des scores et calendriers de tournois (Farsight se met à jour une fois par jour).",
              },
              {
                need: "Feuilleter les drafts, la méta d'un tournoi précis ou les fiches de matchs une par une",
                tool: "gol.gg",
                reason: "Navigation par filtres dédiée aux compétitions, aux champions et aux matchs.",
              },
              {
                need: "Construire un modèle statistique en Python ou R, ou analyser les données en partie de la LPL 2026",
                tool: "Oracle's Elixir",
                reason: "Fichiers CSV téléchargeables, avec stats en partie LPL complètes pour 2026.",
              },
              {
                need: "Suivre les comptes SoloQ des pros, les bootcamps ou les builds du patch actuel",
                tool: "DPM.lol",
                reason: "Suivi multi-comptes en file classée, classements d'équipes et builds du patch.",
              },
              {
                need: "Lire la courbe d'or minute par minute d'une partie officielle hors LPL",
                tool: "Farsight",
                reason: "Courbe d'or et évènements clés depuis 2014, avec une couverture partielle avant 2016.",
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
              Pour voir les taux de victoire mesurés sur la base de Farsight, lis{" "}
              <In href={PATHS.study.fr}>la page sur les taux de victoire du côté bleu, des dragons et de l&apos;or à 15 minutes</In>. Pour le détail des quatre étapes et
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
    dated: `Last updated ${updatedOn("en")}.`,
    sections: [
      {
        id: "overview",
        label: "Overview",
        body: (
          <>
            <p>
              These seven tools do different jobs. Leaguepedia and Liquipedia maintain the reference wikis, gol.gg lets
              you browse matches and drafts through filters, Oracle&apos;s Elixir pairs web stat tables with CSV files
              for offline analysis, DPM.lol (which now integrates DPM Esports, formerly rft.gg) pairs SoloQ tracking
              with an esports portal, and Bo3.gg tracks live match scores and schedules. Farsight answers questions
              written in French or English directly with SQL over a database derived from Leaguepedia.
            </p>
            <p>
              Farsight is free, carries no ads, requires no account for search and is open-source under the{" "}
              <Ext href={SITE.repo}>MIT license</Ext>. Its database covers {LEAGUE_COUNT} leagues since {YEAR_MIN},
              including LFL, LFL Div 2, EMEA Masters, First Stand and the Esports World Cup. Common questions run
              hand-written SQL tools, and a language model writes a read-only query for open-ended ones. Farsight does
              not replace the other sites. It has no Riot game files for the LPL, it does not track SoloQ and it does not
              show live matches.
            </p>
            <ComparisonMatrix
              labels={{ caption: "Comparison of Farsight, Leaguepedia, Liquipedia, gol.gg, Oracle's Elixir, DPM.lol and Bo3.gg", criterion: "Criterion" }}
              rows={[
                {
                  criterion: "Access and pricing",
                  farsight: "Free, no account, ad-free, MIT license.",
                  leaguepedia: "Free with Fandom ads, CC BY-SA 3.0 data.",
                  liquipedia: "Free, CC BY-SA 3.0 community wiki backed by Team Liquid.",
                  golgg: "Free with ads. Patreon removes ads and unlocks extra views.",
                  oraclesElixir: "Free web tables and CSV downloads, optional Patreon support.",
                  dpm: "Free with a paid tier.",
                  bo3: "Free with ads.",
                },
                {
                  criterion: "Pro scope",
                  farsight: `${LEAGUE_COUNT} leagues since ${YEAR_MIN}, including Worlds, MSI, First Stand, EWC, LCK, LPL, LEC, LCS, LFL, LFL Div 2 and EMEA Masters.`,
                  leaguepedia: "Broadest archive across tier-1, regional and historical events.",
                  liquipedia: "International events, major and regional leagues, brackets and transfers.",
                  golgg: "Major leagues, international tournaments and regional leagues in Europe, Asia and the Americas.",
                  oraclesElixir: "Pro matches in web tables and CSV files since 2014.",
                  dpm: "Pro SoloQ tracking and DPM Esports portal (major leagues, players, teams, offseason).",
                  bo3: "Major and regional tournaments with live scores, schedules and match stats.",
                },
                {
                  criterion: "In-game stats and timelines",
                  farsight: "Gold, CS and XP at 10, 15 and 20 minutes, objectives, souls since patch 9.23 and minute-by-minute timelines from Riot game files since 2014, partial coverage before 2016 and none for the LPL.",
                  leaguepedia: "Hosts the raw Riot game files and Cargo tables.",
                  liquipedia: "Event stat tables, picks/bans and tournament summaries.",
                  golgg: "Match gold graphs, draft order, damage and objectives.",
                  oraclesElixir: "Pre-computed in-game columns. Complete for 2026 LPL, partial or missing in earlier years.",
                  dpm: "SoloQ and pro game stats, current-patch builds, team pages and algorithmic ratings.",
                  bo3: "Live scores, match statistics and recent tournament dashboards.",
                },
                {
                  criterion: "Verifiability",
                  farsight: "Read-only SQL, written by hand or by a model, with Leaguepedia links under every answer.",
                  leaguepedia: "Community primary source under CC BY-SA 3.0.",
                  liquipedia: "Open community wiki under CC BY-SA 3.0.",
                  golgg: "Stat tables to read online.",
                  oraclesElixir: "Raw CSV files for reproducible offline scripts.",
                  dpm: "Web profiles, leaderboards and platform-specific ratings.",
                  bo3: "Match sheets and platform-computed tournament aggregates.",
                },
                {
                  criterion: "Known limits",
                  farsight: "No Riot game files for the LPL, partial coverage before 2016, no SoloQ or live scores. A query written by the model can misread the question.",
                  leaguepedia: "Combining seasons takes several pages or a Cargo query.",
                  liquipedia: "No open-ended multi-season query search or minute-by-minute gold graphs.",
                  golgg: "Team comparison and game search require Patreon.",
                  oraclesElixir: "You need a spreadsheet or a script to use the CSV files.",
                  dpm: "Entity-page navigation rather than open-ended multi-season analytical queries.",
                  bo3: "Built for live scores and recent tournaments rather than 2011–present historical queries.",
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
              Farsight answers a specific question with a table and the Leaguepedia pages the figures come from. You can
              ask for a player&apos;s record across seasons, a head-to-head, a champion profile, a best-of series or a
              game&apos;s gold curve. Common questions run hand-written SQL. When none of these queries fits, a language
              model writes one <code>SELECT</code>. Postgres runs it read-only, capped at {MAX_ROWS} rows and{" "}
              {SQL_TIMEOUT_S} seconds. This is the least reliable path. Full details are on{" "}
              <In href={PATHS.how.en}>How Farsight works</In>.
            </p>
            <SubHeading>Leaguepedia</SubHeading>
            <p>
              <Ext href={URLS.leaguepedia}>Leaguepedia</Ext> is the community encyclopedia of LoL esports, published under{" "}
              <Ext href={CC_BY_SA_URL} rel="noreferrer license">
                CC BY-SA 3.0
              </Ext>
              . Farsight&apos;s database comes directly from it. The wiki remains the primary record for transfers,
              tournament formats, schedules and match sheets.
            </p>
            <SubHeading>Liquipedia</SubHeading>
            <p>
              <Ext href={URLS.liquipedia}>Liquipedia</Ext> is the multi-esport community wiki published under{" "}
              <Ext href={CC_BY_SA_URL} rel="noreferrer license">
                CC BY-SA 3.0
              </Ext>
              . It stands out for clean tournament brackets, live schedules, prize pools and fast roster transfer updates.
            </p>
            <SubHeading>gol.gg</SubHeading>
            <p>
              <Ext href={URLS.golgg}>gol.gg</Ext> lets you inspect a tournament through filters, with champion presence
              tables, draft order, match scoreboards and gold graphs. Patreon support removes ads and adds tools such as
              team comparisons and a game search engine.
            </p>
            <SubHeading>Oracle&apos;s Elixir</SubHeading>
            <p>
              <Ext href={URLS.oraclesElixir}>Oracle&apos;s Elixir</Ext> offers player and team stat tables in the browser
              alongside documented seasonal CSV files for offline analysis. LPL in-game columns are complete for 2026 and
              partial or missing for earlier seasons. Patreon support is optional.
            </p>
            <SubHeading>DPM.lol (DPM Esports)</SubHeading>
            <p>
              <Ext href={URLS.dpm}>DPM.lol</Ext> pairs pro SoloQ account tracking, Challenger leaderboards and
              current-patch builds with the DPM Esports portal (following its merge with rft.gg), covering pro match
              pages, teams, players and offseason rosters.
            </p>
            <SubHeading>Bo3.gg</SubHeading>
            <p>
              <Ext href={URLS.bo3}>Bo3.gg</Ext> tracks LoL tournaments with live match scores, schedules, match sheets
              and recent event statistics across a multilingual interface.
            </p>
          </>
        ),
      },
      {
        id: "alternatives",
        label: "Alternative to gol.gg, Oracle's Elixir or Leaguepedia",
        body: (
          <>
            <SubHeading>gol.gg alternative</SubHeading>
            <p>
              Use Farsight when you want free, ad-free team head-to-heads, multi-season player records or filtered game
              lookups without a Patreon tier, including for LFL and EMEA Masters. Keep gol.gg when you want to browse
              full draft orders for a tournament or click through match filters.
            </p>
            <SubHeading>Oracle&apos;s Elixir alternative</SubHeading>
            <p>
              Use Farsight for one-off answers (gold at 15 min, dragon souls, first objectives, seasonal KDA) without
              downloading a CSV into Python or a spreadsheet. Keep Oracle&apos;s Elixir whenever you need raw CSV
              downloads, custom statistical models or 2026 LPL early-game columns. Farsight offers no CSV export and no
              public API.
            </p>
            <SubHeading>Leaguepedia stats alternative</SubHeading>
            <p>
              Farsight builds directly on Leaguepedia data so you can aggregate across seasons in plain English or
              French without writing Cargo queries or opening a dozen pages. Go back to Leaguepedia or Liquipedia for
              transfers, tournament brackets, schedules and primary match pages.
            </p>
          </>
        ),
      },
      {
        id: "when",
        label: "When to use which tool",
        body: (
          <UseCaseTable
            caption="When to use Farsight, Leaguepedia, Liquipedia, gol.gg, Oracle's Elixir, DPM.lol or Bo3.gg"
            headers={{ need: "What you need", tool: "Best fit", reason: "Why" }}
            rows={[
              {
                need: "A multi-season stat or head-to-head in plain English or French with sources",
                tool: "Farsight",
                reason: "Read-only SQL, written by hand or by a model, with Leaguepedia links.",
              },
              {
                need: "Transfer history, tournament brackets, format, schedule or primary-source verification",
                tool: "Leaguepedia / Liquipedia",
                reason: "Community encyclopedias and primary sources for brackets and roster moves.",
              },
              {
                need: "Live match scores and today's tournament schedule",
                tool: "Bo3.gg",
                reason: "Live score tracking and schedules (Farsight updates once a day).",
              },
              {
                need: "Browse a specific tournament's drafts, champion meta or individual match pages",
                tool: "gol.gg",
                reason: "Filter UI built for tournament and match browsing.",
              },
              {
                need: "Custom statistical models in Python or R, or 2026 LPL early-game CSV analysis",
                tool: "Oracle's Elixir",
                reason: "Downloadable CSV datasets, with complete LPL in-game columns for 2026.",
              },
              {
                need: "Track pro SoloQ accounts, bootcamps, ladder ranks or current-patch builds",
                tool: "DPM.lol",
                reason: "Multi-account SoloQ tracking, team leaderboards and current-patch builds.",
              },
              {
                need: "Inspect an official game's minute-by-minute gold curve and events outside the LPL",
                tool: "Farsight",
                reason: "Gold curve and key events since 2014, with partial coverage before 2016.",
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
              To see win rates measured across Farsight&apos;s database, read{" "}
              <In href={PATHS.study.en}>the page on blue side, dragon and 15-minute gold win rates</In>. For the four-step pipeline and the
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
