# Lineup Manager — contexte du projet

Application de gestion de lineup et de suivi de match pour le roller derby, destinée à un usage sur tablette.

## Stack

- Angular 21 (standalone, signals, `@if`/`@for`), TypeScript strict, Tailwind CSS v4 (tokens dans le bloc `@theme` de `src/styles.css`), Angular CDK pour le drag and drop.
- Supabase : seules les leagues, équipes et joueuses sont en base. Lignes, zone Jammers et match restent en mémoire.
- URL et clé **publishable** (`sb_publishable_…`) dans `src/app/core/supabase.config.ts`. Publique par conception, protégée par la RLS. Jamais de clé secrète dans le code.

## Pages

- **`/roster`** : Ligne 1, Ligne 2, Fatline et zone Jammers, alimentées par glisser depuis le Charter. Le compteur compte les blockers présentes dans au moins une ligne, plus les jammers déposées.
- **`/game`** : grille 2/3 – 1/3 à partir de `md`. À gauche : tuiles (jams, points, pénalités, lead), Track, « Lead par ligne », « Stat. jammer » (résumé de la page Statistiques). À droite : Jams (ligne, jammeuse, champ `##`, lead, points +4 / −1, « Gérer » ouvre le volet des pénalités en lignes : barre de 7 segments, boutons − / +, bouton + gris puis orange à 4 et rouge à 6). La colonne Jams s'adapte à sa largeur par container queries (`@xs`). Menu ⋮ : « Synchroniser la base » (sans action) et « Réinitialiser le match ».
  - Track : un seul track SVG (`track-geometry.ts`, en mm d'après le schéma : 20 secteurs, 40 zones). Un clic sur une zone ouvre un éventail d'actions (`action-wheel.ts`) tourné vers le centre du track : « Points ! » et « Kicked out » pour la jammeuse, « Def. lost » (orange) quand la ligne de blockers a perdu la jammeuse adverse, compté en pastille orange dans la zone. Clic sur un secteur = enregistrer et fermer ; clic ailleurs ou Échap = fermer.
- **`/game/statistics`** : mêmes lignes de pénalités que le volet « Gérer » (`shared/penalty-row`, badges Pivot / Offense) : + ajoute une pénalité au dernier jam de la joueuse, − retire sa dernière pénalité du match. 7 pénalités maximum ; ligne orange à 4, rouge à 6, + désactivé à 7. Le même composant Track (`selectable`, lecture seule) y propose un select : une jammeuse (zones vert / jaune → rouge) ou une ligne (pastilles orange), déduit des jams du match.
- **Charter** : drawer (feuille en bas sur mobile). Filtres B, J, P, O exclusifs ; création, édition, suppression. Le titre (« RDT · Quad Guards » + compteur) déplie le choix de league et d'équipe ; le panneau reste ouvert tant qu'aucune équipe n'est choisie.

## Modèle et services

- `PlayerType` : `playerId`, `derbyName`, `surname`, `position` (`B` | `J`), `specialization?` (`P` | `O`), `rotation`.
- `RosterType` : `blockers`, `jammers`, `lines` (`{ name, blockerIds }`), `placedJammerIds`. Une blocker peut être dans plusieurs lignes ; une jammer n'est jamais dans une ligne, seulement dans la zone Jammers.
- `JamType` : `jamNumber`, `jammer`, `lineName`, `note` (champ `##` : deux chiffres au plus, vide sinon), `points`, `lead`, `penalties` (une entrée par pénalité), `passages` (jammeuse) et `blockerPassages` (ligne), en `TrackPassage { zoneId, outcome: 'win' | 'loss' }`.
- `TeamSelectionService` : league et équipe choisies (signals), mémorisées dans `localStorage`.
- `RosterService` : un `effect` sur l'équipe choisie vide les lignes et la zone Jammers puis recharge les joueuses. Mises à jour optimistes : état local d'abord, puis base ; en cas d'erreur, rechargement et message `syncError` dans le Charter.
- `GameService` : jams, points, pénalités, passages. Changer d'équipe ne réinitialise pas les jams.

## Décisions

- Barres de progression : < 25 % rouge, < 50 % orange, < 75 % bleu, sinon vert (`shared/performance-color.ts`).
- Passages jammeuse sur le track : vert pour Points, jaune → rouge pour Kicked out, selon la part de chaque issue ; le volume n'agit que sur l'opacité.
- Cibles tactiles ≥ 44 px. Drag tactile avec 250 ms de délai (`cdkDragStartDelay`). Pas de glisser-relâcher sur l'éventail du track.
- Scrollbars : 12 px sur Chrome, Edge, Safari ; `scrollbar-width: thin` sur Firefox.

## Supabase

- `"League"` : `id`, `created_at`, `"Name"`, `"ShortCode"`. `"Team"` : `id`, `created_at`, `"Name"`, `league_id`. Lecture seule depuis l'application (`LeagueTeamRepository`).
- `"Player"` : `id`, `created_at`, `"playerId"` (text), `"derbyName"`, `surname`, `"position"`, `specialization`, `rotation`, `team_id`. Colonnes nullables. Seul accès : `PlayerRepository`, qui filtre toujours sur `team_id`.
- Le `playerId` n'est unique qu'au sein d'une équipe : une contrainte éventuelle porte sur `(team_id, playerId)`, jamais sur `playerId` seul.
- RLS actuelle, volontairement provisoire : règles ouvertes au rôle `anon` (lecture sur League et Team ; lecture et écriture sur Player).

## Authentification : à faire avant tout usage réel

La clé publishable est dans le code poussé sur GitHub : aujourd'hui, n'importe qui peut lire et modifier les joueuses.

1. Choisir le modèle d'accès (compte unique, plusieurs comptes, équipes avec rôles).
2. Activer Supabase Auth (e-mail et mot de passe ou lien magique), en pensant à la tablette.
3. Côté application : écran de connexion, session conservée, garde de route.
4. Remplacer les règles `anon` par des règles `authenticated` filtrées par équipe (`team_id` relié à `auth.uid()`).

Pièges RLS : RLS sans règle = lecture vide sans erreur et écriture refusée ; `update` et `delete` exigent aussi une règle `select` ; tester avec et sans session ; créer les règles des futures tables du match en même temps que les tables.

## Points en attente

- Infos au survol invisibles sur tablette (texte de zone du track, motif de désactivation d'une carte).
- Hauteur de la page Game en `calc(100dvh-4.5rem)` : à valider sur tablette.
- Persistance du match (jams, passages, pénalités) dans Supabase ; « Synchroniser la base » pourrait appeler `RosterService.loadPlayers()`.
- Bundle initial au-dessus du budget de 500 kB depuis `@supabase/supabase-js` : envisager un chargement différé.

## Commandes et consignes

- Build : `npx ng build`. Serveur de dev : `npx ng serve` (port 4200).
- Ce fichier décrit un état à une date donnée : vérifier dans le code avant d'affirmer qu'un élément existe.
- Répondre de façon concise, en français.
