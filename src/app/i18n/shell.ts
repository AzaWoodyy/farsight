import type { Locale } from "./locales";

const fr = {
  tagline: "L'esport League of Legends (LoL) en une question",
  description:
    "Farsight répond gratuitement sur l'esport League of Legends (LoL) avec des données depuis 2011 : Worlds, MSI, LEC, LCK, LPL, LCS, LFL, EMEA Masters.",
  dataset:
    "Wiki communautaire de l'esport League of Legends : résultats des matchs, compositions, picks et bans, statistiques des joueurs et des équipes de chaque compétition.",
  homeLabel: "Farsight, retour à l'accueil",
  skip: "Aller au contenu",
  chat: { label: "Conversation", short: "Chat", stage: "bêta", trail: "conversation (bêta)", opening: "Ouverture de la conversation…", closed: "La conversation n’est pas ouverte sur ce site pour l’instant." },
  nav: { label: "Pages du site", competitions: "Compétitions", study: "Étude", compare: "Comparatif", how: "Fonctionnement" },
  theme: { toLight: "Passer au thème clair", toDark: "Passer au thème sombre" },
  footer: {
    data: "Données",
    icons: "icônes",
    photos: "photos des joueurs et logos des équipes © Riot Games, les ligues et les équipes, via Leaguepedia",
    madeBy: "Projet réalisé par",
    privacy:
      "Questions enregistrées sans adresse IP ni identifiant, envoyées au modèle de langage et visibles dans l'adresse de la page : évite d'y mettre des informations personnelles.",
    riot: "Farsight n'est ni approuvé ni sponsorisé par Riot Games.",
    competitions: "Compétitions",
    how: "Comment Farsight fonctionne",
    compare: "Comparatif",
    study: "Étude des données",
    legal: "Mentions légales et confidentialité",
    source: "Code source (GitHub)",
  },
  share: {
    questions: ["Faker contre Chovy", "Stats d'Azir aux Worlds 2025", "Champions les plus bannis en LCK 2025"],
    credit: "Données Leaguepedia et Riot Data Dragon · askfarsight.com",
  },
  notFound: { title: "Page introuvable", home: "Retour à l'accueil" },
  home: {
    proof: {
      pager: "Réponse affichée",
      sources: "Sources :",
      open: "Voir la réponse complète",
      wins: "victoires",
      record: (games: number, wins: number) => `${games} partie${games > 1 ? "s" : ""}, ${wins} V`,
      duel: {
        met: (games: number) => `${games} partie${games > 1 ? "s" : ""} l'un contre l'autre`,
        allInLane: (role: string) => `, au poste ${role}`,
        game: "une de leurs parties",
        gameOf: (day: string) => `partie du ${day}`,
      },
      teams: {
        seriesWon: "séries gagnées",
        summary: (series: number, gamesA: number, gamesB: number) => `${series} série${series > 1 ? "s" : ""} entre elles, ${gamesA} à ${gamesB} en parties`,
      },
      series: {
        gamesWon: "parties gagnées",
        game: (n: number) => `game ${n}`,
        won: "victoire",
        side: { blue: "côté bleu", red: "côté rouge" },
      },
      champion: {
        picks: "picks",
        bans: "bans",
        presence: (part: string, games: number) => `pris ou banni dans ${part} des ${games} parties`,
        summary: (picks: number, winrate: string, kda: string | null) => `${picks} partie${picks > 1 ? "s" : ""} jouée${picks > 1 ? "s" : ""}, ${winrate} de victoires${kda ? `, KDA ${kda}` : ""}`,
      },
      runes: {
        winsLosses: "victoires et défaites",
        summary: (games: number) => `${games} partie${games > 1 ? "s" : ""}, par keystone`,
      },
    },
    coverage: {
      text: (games: string, competitions: number) => `${games} parties de ${competitions} compétitions`,
      updated: (day: string) => `, à jour au ${day}`,
      link: "Voir ce que la base couvre",
    },
    hubs: {
      heading: "Dix compétitions ont leur propre page",
      all: "Toutes les compétitions",
      groups: { international: "International", major: "Ligues majeures", regional: "France & EMEA" },
      games: "parties",
    },
    study: {
      heading: "Côté bleu, dragons et or à 15 minutes",
      text: "Des taux de victoire comptés sur les parties pros de la base, sans échantillon ni estimation. La méthode, la couverture et les limites sont sur la même page.",
      link: "Lire l'étude",
      parts: [
        { hash: "cotes", title: "Côté bleu contre côté rouge", measure: "par compétition, LPL comprise" },
        { hash: "dragons", title: "Âmes du dragon et dragon ancestral", measure: "par élément, depuis le patch 9.23" },
        { hash: "or-15", title: "Avance d'or à 15 minutes", measure: "par tranche de 1 000 d'or" },
        { hash: "objectifs", title: "Premiers objectifs", measure: "first blood, dragon, héraut, tourelle, baron" },
      ],
    },
  },
};

export type Shell = typeof fr;

const en: Shell = {
  tagline: "League of Legends (LoL) esports in one question",
  description:
    "Farsight answers League of Legends (LoL) esports questions for free, with data since 2011: Worlds, MSI, LEC, LCK, LPL, LCS, LFL, EMEA Masters.",
  dataset:
    "Community wiki of League of Legends esports: match results, drafts, picks and bans, player and team statistics of every competition.",
  homeLabel: "Farsight, back to the home page",
  skip: "Skip to content",
  chat: { label: "Conversation", short: "Chat", stage: "beta", trail: "conversation (beta)", opening: "Opening the conversation…", closed: "The conversation is not open on this site for now." },
  nav: { label: "Site pages", competitions: "Competitions", study: "Study", compare: "Compare", how: "How it works" },
  theme: { toLight: "Switch to the light theme", toDark: "Switch to the dark theme" },
  footer: {
    data: "Data from",
    icons: "icons from",
    photos: "player photos and team logos © Riot Games, the leagues and the teams, via Leaguepedia",
    madeBy: "Built by",
    privacy:
      "Questions are logged without an IP address or an identifier, sent to the language model and visible in the page address: avoid personal information.",
    riot: "Farsight isn't endorsed or sponsored by Riot Games.",
    competitions: "Competitions",
    how: "How Farsight works",
    compare: "Compare tools",
    study: "Data study",
    legal: "Legal notice and privacy",
    source: "Source code (GitHub)",
  },
  share: {
    questions: ["Faker vs Chovy", "Azir stats at Worlds 2025", "Most banned champions in LCK 2025"],
    credit: "Data from Leaguepedia and Riot Data Dragon · askfarsight.com",
  },
  notFound: { title: "Page not found", home: "Back to the home page" },
  home: {
    proof: {
      pager: "Answer shown",
      sources: "Sources:",
      open: "See the full answer",
      wins: "wins",
      record: (games, wins) => `${games} game${games === 1 ? "" : "s"}, ${wins} W`,
      duel: {
        met: (games) => `${games} game${games === 1 ? "" : "s"} against each other`,
        allInLane: (role) => `, in the ${role} lane`,
        game: "one of their games",
        gameOf: (day) => `game of ${day}`,
      },
      teams: {
        seriesWon: "series won",
        summary: (series, gamesA, gamesB) => `${series} series between them, ${gamesA} to ${gamesB} in games`,
      },
      series: {
        gamesWon: "games won",
        game: (n) => `game ${n}`,
        won: "win",
        side: { blue: "blue side", red: "red side" },
      },
      champion: {
        picks: "picks",
        bans: "bans",
        presence: (part, games) => `picked or banned in ${part} of the ${games} games`,
        summary: (picks, winrate, kda) => `${picks} game${picks === 1 ? "" : "s"} played, ${winrate} won${kda ? `, KDA ${kda}` : ""}`,
      },
      runes: {
        winsLosses: "wins and losses",
        summary: (games) => `${games} game${games === 1 ? "" : "s"}, by keystone`,
      },
    },
    coverage: {
      text: (games, competitions) => `${games} games from ${competitions} competitions`,
      updated: (day) => `, up to date as of ${day}`,
      link: "See what the database covers",
    },
    hubs: {
      heading: "Ten competitions have their own page",
      all: "All competitions",
      groups: { international: "International", major: "Major leagues", regional: "France & EMEA" },
      games: "games",
    },
    study: {
      heading: "Blue side, dragons and 15-minute gold",
      text: "Win rates counted on the pro games in the database, with no sampling and no estimate. The method, the coverage and the limits are on the same page.",
      link: "Read the study",
      parts: [
        { hash: "sides", title: "Blue side vs red side", measure: "by competition, LPL included" },
        { hash: "dragons", title: "Dragon souls and Elder Dragon", measure: "by element, since patch 9.23" },
        { hash: "gold-15", title: "Gold lead at 15 minutes", measure: "by steps of 1,000 gold" },
        { hash: "objectives", title: "First objectives", measure: "first blood, dragon, herald, tower, baron" },
      ],
    },
  },
};

export const SHELL: Record<Locale, Shell> = { fr, en };
