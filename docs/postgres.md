# Postgres (Neon)

L'app lit Postgres à `DATABASE_URL`, sur Neon en production, depuis le 20/11/2026 (#135). Les données se mettent à jour
chaque jour sans redéploiement. Il n'y a plus de fichier SQLite ni de Data release hebdomadaire : Postgres et R2 sont
les deux seuls endroits où vivent les données. Ce document décrit le fonctionnement, l'exploitation et le passage
depuis SQLite.

## Fonctionnement

- **Accès** : tout le code passe par l'interface asynchrone `Db` (`src/lib/db/index.ts`). Le schéma et les index
  d'alias sont lus une fois par connexion et gardés 5 minutes, les alias d'une question en une seule requête.
- **Driver** (`src/lib/db/postgres.ts`) : node-postgres (TCP) partout, y compris sur Vercel. C'est ce que Neon conseille
  sur Fluid compute, avec `attachDatabasePool` et l'hôte poolé (`-pooler`). Le driver serverless de Neon (pool WebSocket)
  reste disponible avec `DATABASE_DRIVER=neon`, pour un runtime sans TCP. COUNT/SUM (bigint) et AVG (numeric) sont lus
  comme des nombres.
- **Schéma** : migrations versionnées en SQL (`db/migrations/NNNN_nom.sql`), appliquées dans l'ordre, chacune dans sa
  transaction, avec une somme de contrôle dans `schema_migrations` (`scripts/db/migrations.ts`). L'app refuse une base
  dont la dernière migration est antérieure à `PG_MIGRATION_READ` (`src/lib/db/schema.ts`, `PG_MIGRATION` sauf quand le
  code tolère l'absence de ce qu'ajoute la dernière, comme `teams.logo` de la migration 3) et accepte une base plus récente :
  une migration ne fait donc qu'ajouter, et garde tout ce que le code précédent lit. Les colonnes texte sont en
  `COLLATE "C"` : mêmes tris et comparaisons qu'en SQLite, quelle que soit la locale du serveur.
- **Chargement** (`bun run db:load`, `scripts/db/load.ts`) : les lignes viennent de `scripts/data/derive.ts`.
  Elles sont copiées (`COPY`) dans un schéma neuf `farsight_next`, construit par toutes les migrations et ouvert aux
  rôles de l'app dans la même transaction, puis analysées. Un chargement qui échoue ne laisse donc aucun schéma
  à moitié construit.
  - Avant toute écriture, les lignes dérivées passent les contrôles de `scripts/data/checks.ts` : pas de ligne sans son
    parent, pas de ligue du périmètre sans partie, aucun fichier que `data:fetch` n'aurait pas enregistré (résumés
    in-game, photos, sigles, calendrier, logos), aucun résumé in-game d'une dérivation plus ancienne.
    `--allow-older-summaries` garde les résumés d'une dérivation ancienne encore compatible (la CI, dont le snapshot
    épinglé ne se recalcule pas) ; `--allow-incomplete` charge quand même (cache local partiel).
  - Avant la bascule, au moins 98 % des joueurs avec photo doivent le rester, et chaque ligue doit garder au moins
    ses tournois joués (avec parties ou classement ; une page vide d'un tournoi à venir peut disparaître), parties, lignes de joueurs, parties in-game et
    classements. Sinon, le schéma préparé est supprimé et la base en place ne change pas ; `--allow-shrink` force le
    chargement.
  - La bascule tient en deux renommages dans une transaction : l'app voit l'ancienne base jusqu'au commit, puis la
    nouvelle.
  - `--in-place` (ou `DATABASE_SIZE_LIMIT_MB`, quand le stockage du plan ne tient pas deux copies) recharge sous le même
    nom, après la même comparaison. Le schéma en place est supprimé avant la transaction, pour libérer sa place, puis
    reconstruit dans la transaction. L'app n'a alors pas de données pendant le chargement. S'il échoue avant le commit, la base
    reste sans schéma (l'app répond `relation "schema_migrations" does not exist`) jusqu'au prochain `db:load` réussi,
    qui la recharge normalement.
  - `bun run db:migrate` applique une migration d'index ou de vue en place.
- **Rôles** (`db/roles.sql`) : le propriétaire charge ; `farsight_app`, celui de l'app, est en lecture seule avec un
  `statement_timeout` de 10 s ; `farsight_sql` ne lit que les vues `v_*`.
- **Fils et usage de la conversation** (`db/threads.sql`, `src/lib/threads/store.ts`) : ce que les comptes écrivent vit
  à part des données, dans le schéma `farsight_users`, par le rôle `farsight_threads` et sa propre chaîne de connexion
  (`THREADS_DATABASE_URL`).
  - `threads` : une ligne par conversation (identifiant UUID choisi par le navigateur, identifiant Clerk du compte,
    titre, messages en un document `jsonb`, date de mise à jour), avec un index par compte et date. `usage` : un
    compteur de messages par compte et par jour UTC.
  - `farsight_threads` n'a de droits que sur ce schéma (`search_path = farsight_users`, `statement_timeout` de 5 s) et
    ne lit rien des données esport ; `farsight_app` reste en lecture seule et n'a aucun droit sur `farsight_users`.
  - `db:load` échange le schéma `farsight` et ne touche jamais `farsight_users` : une mise à jour des données ne perd
    aucune conversation. `db/threads.sql` n'est pas une migration de `db/migrations` : il se lance à la main, une fois
    par base, et se relance sans risque.
  - Limites appliquées par le code : 30 conversations par compte, 600 ko par conversation, 100 messages par compte et
    par jour ; les compteurs de plus de 7 jours sont effacés au fil des messages. Un compte supprimé chez Clerk
    emporte ses lignes des deux tables.
  - L'app ouvre pour ce rôle un pool à part, de 3 connexions au plus.
- **SQL généré** (`src/lib/db/generated-query.ts`, `src/lib/agent/guard.ts`) : transaction `READ ONLY`,
  `SET LOCAL ROLE farsight_sql`, `statement_timeout` de 4 s, au plus 200 lignes et 2 Mo, coupés côté serveur. C'est la
  base qui refuse une table de base, une écriture ou une fonction serveur.
  - La passe statique ne lit que les chaînes `'…'` et les commentaires `--`, terminés par un saut de ligne ou un retour
    chariot, comme Postgres. Elle refuse ce que Postgres lirait autrement (`E'…'`, `$`, commentaires `/* */`, `U&`)
    et les fonctions serveur (`pg_*`, `set_config`, `query_to_xml`…).
  - Limite connue : la session reste celle de `farsight_app`, qu'une fonction exécutant du SQL dynamique pourrait
    rétablir ; la passe statique refuse ces fonctions. Durcissement possible : une connexion dédiée, ouverte directement
    comme `farsight_sql`.
- **Runtime** : aucune base dans les fonctions (`/api/ask` pèse 37 Mo), région `fra1`, la même que Neon
  (`aws-eu-central-1`). `next.config.ts` lit les chiffres de la page « comment ça marche » et la date du sitemap dans
  Postgres au démarrage du build : `DATABASE_URL` doit être défini pour le build.
- **CI** : un Postgres 18 en conteneur de service, chargé par `db:load` depuis le snapshot épinglé (`ci/data.json` :
  `ci/raw.tar.zst` et `ingame.jsonl.zst` de la release GitHub épinglée, gardée pour cet usage). Mêmes données à chaque run, sans compte externe.

## En production

- **Neon** : projet Postgres 18 en région AWS Europe Central 1 (Francfort), base `neondb`, plan Launch. Le compute
  s'endort après 5 minutes sans activité (`suspend_timeout_seconds: 0`, depuis le 04/12/2026) et monte de 0,25 à
  2 unités. La première requête après 5 minutes de calme paie le réveil : 4,7 et 7,5 s mesurées sur un lien de
  réponse (`/en?q=…`) le 04/12/2026, dont 1,2 et 2,7 s de démarrage du compute (le reste n'est pas attribué, sans
  doute les caches froids de Postgres), contre 0,3 à 0,6 s base éveillée. Toujours allumé
  (`suspend_timeout_seconds: -1`), il coûtait environ 20 $ par mois, pour une vingtaine de minutes de requêtes en
  deux semaines.
- **Vercel** : `DATABASE_URL` en Production et en Preview, chaîne poolée de `farsight_app` avec
  `sslmode=verify-full`. Une preview lit donc la base de production, en lecture seule. En Preview, Langfuse trace sous
  l'environnement `preview`.
- **GitHub** : `NEON_DATABASE_OWNER_URL` (propriétaire, hôte direct) charge, `NEON_DATABASE_URL` (`farsight_app`)
  vérifie.
- **Mise à jour** (`.github/workflows/postgres-update.yml`) : chaque jour à 05:23 UTC et à la demande, depuis `main`
  seulement. Elle reprend les résumés in-game que le run précédent a laissés sur R2 (`derived/ingame.jsonl.zst`, réécrit
  à la fin de chaque run ; si l'objet manque, ils sont recalculés depuis les JSON de R2, une dizaine de minutes), relit
  Leaguepedia en entier (environ 17 minutes), complète le JSON Riot des nouvelles parties (R2 d'abord, puis le wiki, 30 minutes au plus) et Data
  Dragon, lance `db:load` puis pose la question de référence sur Neon. L'app lit les nouvelles données au plus
  5 minutes après le chargement. Une seule ingestion à la fois (groupe de concurrence `leaguepedia-ingestion`). GitHub coupe un cron après 60 jours sans activité sur un dépôt public : le réactiver
  depuis l'onglet Actions.
- **Deploy** ne dépend plus des données : il déploie après la CI de `main`, ou à la demande.

## Opérations

Les chaînes de connexion ne vont que dans `.env` ou `.env.local` (ignorés par git), les secrets GitHub et les variables
Vercel.

- **Charger à la main** :

  ```sh
  DATABASE_OWNER_URL=… bun run db:load
  ```

- **Vérifier en lecture seule** :

  ```sh
  DATABASE_URL=… bun run eval --deterministic --strict --exclude-tags=timeline
  ```

- **Mesurer la latence** (règles seules, médiane par question et percentiles ; `first` est la première question) :

  ```sh
  DATABASE_URL=… bun scripts/bench/questions.ts --out=bench.json --passes=3
  bun scripts/bench/questions.ts --compare=a.json,b.json
  ```

- **Rebrancher un projet Neon neuf** :
  1. Créer le projet en Postgres 18, région Francfort.
  2. Créer les rôles, avec un mot de passe aléatoire d'au moins 16 caractères :

     ```sh
     psql "$DATABASE_OWNER_URL" -v ON_ERROR_STOP=1 -v app_password="'…'" -f db/roles.sql
     ```

  3. Lancer `db:load` avec la chaîne directe du propriétaire.
  4. Mettre à jour `DATABASE_URL` sur Vercel et les deux secrets GitHub.
  5. Si la conversation est ouverte, recréer son schéma et son rôle, puis mettre à jour `THREADS_DATABASE_URL` sur
     Vercel (les conversations de l'ancien projet ne suivent pas) :

     ```sh
     psql "$DATABASE_OWNER_URL" -v ON_ERROR_STOP=1 -v threads_password="'…'" -f db/threads.sql
     ```

- **Livrer une migration de table ou de vue** : la base doit passer avant le code, sinon le code neuf refuse
  l'ancienne base. Exception : un code qui lit ce qu'ajoute la migration seulement quand c'est là garde
  `PG_MIGRATION_READ` à la migration précédente, et se déploie avant le chargement (migration 3, `docs/deploy.md`).
  1. Désactiver le workflow Deploy (`gh workflow disable Deploy`), puis merger la PR. Annuler un Deploy déjà lancé ne
     suffit pas : Vercel peut avoir reçu le déploiement, et son build réussit sur l'ancienne base.
  2. Lancer « Postgres update » à la demande depuis `main` et attendre son succès : l'app en place lit la base migrée.
  3. Réactiver Deploy (`gh workflow enable Deploy`) et le lancer à la demande.

## En local

```sh
docker run -d --name farsight-pg --shm-size=1g -p 5432:5432 -e POSTGRES_PASSWORD=postgres -e POSTGRES_INITDB_ARGS="--locale=C.UTF-8" postgres:18
psql postgres://postgres:postgres@localhost:5432/postgres -c "CREATE DATABASE farsight_test"
psql postgres://postgres:postgres@localhost:5432/postgres -v app_password="'local'" -f db/roles.sql
DATABASE_OWNER_URL=postgres://postgres:postgres@localhost:5432/postgres bun run db:load
export DATABASE_URL=postgres://farsight_app:local@localhost:5432/postgres
export TEST_DATABASE_URL=postgres://postgres:postgres@localhost:5432/farsight_test
bun run verify
```

## Revenir en arrière

- **Données** : relancer `db:load` depuis un cache brut plus ancien, ou restaurer la base Neon à un instant donné, dans
  la fenêtre d'historique du plan.

## Passage depuis SQLite (20/11/2026)

Éval déterministe 303/303 sur SQLite, Postgres et Neon. Sur les 307 questions, 244 réponses sont identiques à celles de
SQLite ; les 63 autres ne diffèrent que par :

- l'ordre des ex aequo (une question de suite sur un coéquipier qui a autant de parties qu'un autre) ;
- l'ordre des pages sources agrégées (`json_agg(DISTINCT …)` trie, SQLite gardait l'ordre de lecture) ;
- 10 arrondis à la demi-unité : Postgres calcule les moyennes en décimal exact (6,145 → 6,15), SQLite en flottant
  (6,14).

| | SQLite | Postgres 18 local | Neon depuis Paris |
|---|---|---|---|
| Latence par question, p50 | 14 ms | 23 ms | 254 ms |
| p95 | 73 ms | 127 ms | 538 ms |
| p99 | 1 282 ms | 208 ms | 650 ms |
| max | 2 422 ms | 212 ms | 715 ms |
| Taille de la base | 169 Mo (fichier) | 577 Mo | 575 Mo |
| Chargement complet | 11,6 s (`data:build`) | 24,6 s | 33,7 à 44 s |
| Taille de `/api/ask` | ≈ 175 Mo | 37 Mo | 37 Mo |

Depuis Paris, chaque requête paie l'aller-retour vers Francfort (une quinzaine par question) : c'est un majorant. En
production, depuis `fra1`, une question est comprise en environ 45 ms et exécutée en environ 20 ms ; la phrase écrite
par le LLM prend environ 1 s.
