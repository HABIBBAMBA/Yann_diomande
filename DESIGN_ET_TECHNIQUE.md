# Design, Polices & Stack Technique — Yan Diomandé 3D

> Récapitulatif complet de tout ce qui a été utilisé pour concevoir et développer le site (polices, couleurs, thèmes dynamiques, animations, bibliothèques, assets et base de données).

---

## 1. Polices d’écriture *(Google Fonts via `next/font/google`)*

Configurées dans `src/app/layout.tsx` avec `subsets: ['latin']` et `display: 'swap'`.

| Police | Variable CSS | Graisses / Styles | Utilisation |
| :--- | :--- | :--- | :--- |
| **`Cormorant Garamond`** | `--font-display` | `400`, `500`, `600`, `700` · `normal` & `italic` | Titres éditoriaux, noms d’équipes, grand filigrane en contour (`.font-display`, `.outline-watermark`) |
| **`Inter`** | `--font-inter` | Variable (`100`–`900`) | Police principale de l’interface, navigation, paragraphes, formulaires et tableaux |
| **`JetBrains Mono`** | `--font-mono` | Variable (`100`–`800`) | Chiffres clés, compteurs, dates, scores, notes, badges de numéros (`tabular-nums`) |

### Règles typographiques
- **`font-variant-numeric: tabular-nums`** sur toutes les stats, scores, dates et notes pour éviter tout décalage horizontal lors des mises à jour.
- **Lissage optique** : `-webkit-font-smoothing: antialiased` et `text-rendering: optimizeLegibility`.
- **Filigrane monumental en contour** (`.outline-watermark`) :
  ```css
  color: transparent;
  -webkit-text-stroke: 1.25px rgba(246, 243, 236, 0.14);
  line-height: 0.88;
  letter-spacing: -0.02em;
  ```

---

## 2. Palettes de couleurs & thèmes dynamiques

Définies dans `src/config/kits.config.ts` et appliquées à **toute la page** via `src/components/KitThemeProvider.tsx` (`document.documentElement.style.setProperty(...)`).

| Équipe | Fond (`--theme-bg`) | Fond alt (`--theme-bg-alt`) | Surface | Surface carte | Accent (`--theme-accent`) | Accent alt | Texte bouton | Filigrane |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **Real Madrid** | `#0B0B0D` | `#050506` | `#141416` | `#1C1C20` | `#FEBE10` (or) | `#FFFFFF` | `#0B0B0D` | `Madrid` |
| **Côte d’Ivoire** | `#06291F` | `#041C15` | `#0B3A2C` | `#104938` | `#F77F00` (orange) | `#009E60` (vert) | `#06291F` | `Éléphants` |
| **RB Leipzig** | `#0E111E` | `#090B14` | `#171C30` | `#202640` | `#DD0741` (rouge) | `#FFFFFF` | `#FFFFFF` | `Leipzig` |
| **CD Leganés** | `#081A33` | `#051123` | `#0E284B` | `#143662` | `#4EA1FF` (bleu) | `#FFFFFF` | `#081A33` | `Leganés` |
| **Neutre** *(fallback)* | `#0F172A` | `#0B1120` | `#1E293B` | `#273449` | `#CBD5E1` | `#FFFFFF` | `#0F172A` | `Club` |

### Couleurs de texte par défaut
- Primaire : `#F6F3EC`
- Secondaire : `rgba(246, 243, 236, 0.80)`
- Discret / métadonnées : `rgba(246, 243, 236, 0.58)`

### Barème couleur des notes d’après-match (`/10`)
| Tranche | Couleur | Variable CSS | Fond | Bordure |
| :--- | :--- | :--- | :--- | :--- |
| **< 6,0** | Rouge | `--rating-red` (`#E04F43`) | `#2A1211` | `#692823` |
| **6,0 – 6,9** | Orange | `--rating-orange` (`#E8872E`) | `#2B1C0E` | `#6F451A` |
| **7,0 – 7,9** | Vert | `--rating-green` (`#1EA86D`) | `#0E261C` | `#1C5B40` |
| **≥ 8,0** | Doré | `--rating-gold` (`#FEBE10`) | `#241F0D` | `#78621E` |

### Rideau comparatif (`SplitCurtain`)
- Côté gauche **verrouillé Côte d’Ivoire** : `#0A332A` / `#F77F00` / `#009E60` / `#FFFFFF`
- Côté droit **verrouillé Real Madrid** : `#0A0A0C` / `#FEBE10` / `#FFFFFF`
- Séparateur central et poignée **« Glisser »** : `#FEBE10`

---

## 3. Stack technique & bibliothèques (`package.json`)

### Dépendances principales
| Paquet | Version | Rôle |
| :--- | :--- | :--- |
| `next` | `^15.3.4` *(15.5.31 installée)* | Framework App Router (SSR / routes API / optimisation) |
| `react` / `react-dom` | `^19.1.0` | Interface utilisateur |
| `tailwindcss` / `@tailwindcss/postcss` | `^4.3.5` | Styles utilitaires CSS v4 |
| `three` | `^0.188.0` | Moteur 3D WebGL (globe du parcours, drapeau, fallback `.glb`) |
| `@react-three/fiber` | `^9.8.2` | Intégration React 19 pour Three.js |
| `@react-three/drei` | `^10.7.9` | `OrbitControls`, `Environment`, `Lightformer`, `ContactShadows`, `Text`, `useGLTF`, `useTexture` |
| `@theatre/core` | `^0.7.2` | Séquences et keyframes d’animation (compatible React 19) |
| `gsap` | `^3.15.1` | Animations au défilement (`ScrollTrigger`) |
| `@supabase/supabase-js` | `^2.50.0` | Base PostgreSQL, Realtime et Auth |
| `@supabase/ssr` | `^0.6.1` | Sessions SSR Next.js (cookies sécurisés pour `/admin`) |
| `lucide-react` | `^1.96.0` | Icônes filaires vectorielles |
| `zod` | `^3.25.0` | Validation stricte des formulaires et routes API `/admin` |

### Outils de développement
- `typescript` (`^5.8.3`)
- `tsx` (`^4.19.4`) — exécution des scripts TS et tests (`node:test`)
- `@types/node` (`^22.15.0`), `@types/react` (`^19.1.0`), `@types/react-dom` (`^19.1.0`), `@types/three` (`^0.188.0`)

---

## 4. Animations & effets visuels

1. **Transitions de thème globales** (`src/app/globals.css`)
   - `background-color 650ms cubic-bezier(0.22, 1, 0.36, 1)`
   - `border-color 500ms ease`, `color 400ms ease`
2. **Silhouettes joueurs détourées** (`src/components/AnimatedKitShowcase.tsx`)
   - Parallaxe / inclinaison 3D au survol : `perspective(1200px) rotateX(...) rotateY(...)`
   - Entrée cinématique (`kitImageEnter`, `580ms`) : zoom `1.08 → 1`, glissement `14px → 0`, rotation `-8deg → 0deg`
   - Respiration douce continue (`kitImageIdle`, `5.2s ease-in-out infinite`)
   - Socle lumineux 3D ovale incliné (`rotateX(68deg)`) et `drop-shadow`
3. **Vitrine des trophées** (`src/components/three/TrophyShowcase3D.tsx`)
   - Photos PNG natives haute netteté sur scène en perspective (`perspective: 1400px`)
   - Lévitation & balancement 3D : `trophyFloatActive` (`4.6s`, `-10deg ↔ +10deg`) et `trophyFloatIdle` (`5.8s`)
   - Anneau lumineux sur le piédestal du trophée actif
4. **Theatre.js Core** (`src/lib/theatre/state.ts` & `src/lib/theatre/project.ts`)
   - Project : `Yan Diomande 3D` (`definitionVersion: '0.4.0'`)
   - Sheets : `HeroSplit`, `KitShowcase`, `JerseyDissolve`, `PostMatchRating` (`0 → note`), `Player_idle`, `Player_dribble`, `Player_shoot`, `Player_celebrate`
5. **Accessibilité cinétique**
   - Support complet de `@media (prefers-reduced-motion: reduce)` : désactive automatiquement les animations continues et réduit les transitions.

---

## 5. Assets visuels (`public/images/`)

### Silhouettes joueurs PNG détourées (`public/images/kits/`)
- `real-madrid.png`
- `cote-divoire.png`
- `rb-leipzig.png`
- `leganes.png`

### Logos de fond (`public/images/logos/`)
- `real-madrid.png`
- `cote-divoire.png`
- `rb-leipzig.png`
- `leganes.png`

### Photos des trophées PNG (`public/images/trophies/`, mappées dans `src/config/trophies.config.ts`)
- `upsl-premier-division-2023.png` *(Titre collectif — AS Frenzi)*
- `caf-young-player-2026.png` *(Meilleur jeune joueur africain, CAF Awards 2026)*
- `real-madrid-potm-2026-11.png` *(Joueur du mois nov. 2026 — Real Madrid)*
- `bundesliga-rookie-season-2025-2026.png` *(Rookie de la saison / VDV — 2025-2026)*
- `bundesliga-potm-2026-04.png` *(Joueur du mois avril 2026 — Bundesliga)*
- `bundesliga-rookie-month-2026-02.png` *(Rookie du mois fév. 2026 — Bundesliga)*
- `bundesliga-rookie-month-2025-12.png` *(Rookie du mois déc. 2025 — Bundesliga)*

### Modèle 3D optionnel
- `public/models/player.glb` *(auto-détecté via `/api/player-model` s’il est ajouté plus tard)*
- Script Blender prêt à l’emploi : `scripts/blender/yan_atelier_jersey.py`

---

## 6. Sources externes, base de données & APIs

- **Supabase** : PostgreSQL + **Row Level Security (RLS)** + **Supabase Auth** (`public.admin_allowlist` & `public.is_admin()`) + **Supabase Realtime** (`player_match_stats`, `fixtures`, `sync_status`, `player_profile`).
- **API-Football v3** (`https://v3.football.api-sports.io/`, en-tête `x-apisports-key`, serveur uniquement) : matchs, compos, notes, stats, blessures, transferts, trophées.
- **GNews API v4** (`https://gnews.io/api/v4/search`, serveur uniquement) : titres, sources, dates et liens externes uniquement.
- **Alertes clubs inconnus** : Resend, Discord Webhook ou Telegram Bot (variables serveur).

---

## 7. Pages & scripts utiles

### Pages Next.js
- `/` — Accueil héro dynamique, note temps réel, rideau **« Glisser »**, parcours interactif, galerie 4 maillots, prochain match
- `/selection` — Côte d’Ivoire
- `/club/[slug]` — `real-madrid`, `rb-leipzig`, `leganes` *(ou maillot neutre)*
- `/vestiaire` — Changement de maillot, thème global et compteurs animés sans rechargement
- `/performances` — 5 vues : Match par match, Récent (5), Semaine (`Africa/Abidjan`), Mois comparé, Année civile / Saison sportive
- `/trophees` — Vitrine animée des 7 trophées, titres collectifs/individuels séparés & partenaires
- `/histoire` — Globe 3D du trajet + frise chronologique publique filtrable
- `/actualites` — Titres GNews (sans article complet)
- `/admin` — Console protégée par Supabase Auth (`honors_trophies` et `partnerships`)

### Commandes NPM
```bash
npm run dev            # Démarrer en local
npm run typecheck      # Vérifier TypeScript
npm run test:unit      # Lancer les tests unitaires (26 tests)
npm run build          # Compiler en production
npm run sync:discover  # Découvrir les IDs officiels API-Football
npm run sync:test      # Tester la config API-Football / GNews
npm run sync:run       # Lancer la synchro conditionnelle serveur
```

---

## 8. Inspirations & principes de design
- **Éditorial luxe** : fond profond réactif par club/pays, typographie serif + sans + mono, filigrane en contour géant, navbar épurée sur une seule ligne (`64 px`) + tiroir latéral.
- **Studio Blender** : éclairage softbox (`Environment` + `Lightformer`), ombres de contact (`ContactShadows`), `ACESFilmicToneMapping`.
- **Règle de données** : aucune statistique inventée ni codée en dur dans l’interface — toute valeur absente affiche **« En attente »**.
- **Droits** : mention « Site de fan non officiel » en pied de page ; aucun article complet reproduit. *(Avant une mise en ligne publique, vérifier les autorisations pour les écussons, sponsors et logos présents sur les visuels importés.)*
