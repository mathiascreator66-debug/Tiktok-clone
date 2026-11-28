# AfriVoix — dossier de passation (HANDOFF)

Pour une IA qui reprend le projet avec Mathias : lis d’abord **[LIS-MOI-IA.md](./LIS-MOI-IA.md)** (rôle, vision, règles d’exploitation, prompt de démarrage). Ce fichier-ci reste le dossier technique.

Document destiné à **n’importe quelle IA** (ou développeur) qui reprend le projet. Lis ce fichier en entier avant de modifier le code.

- **Produit :** AfriVoix (orthographe officielle **avec un i**) — réseau social africain de vidéos courtes, style TikTok.
- **Slogan :** Nos voix | Notre Afrique | Un monde meilleur.
- **Propriétaire / utilisateur :** Mathias Béni (francophone, Bénin). S’adresser à lui en français, tutoiement OK.
- **Dépôt GitHub :** https://github.com/mathiascreator66-debug/Tiktok-clone  
  Le dossier local (et **cette archive**) peut être **en avance** sur GitHub : des correctifs récents (son du fil, clics, contrastes thème clair) n’étaient pas commités / poussés au moment de la passation. **Cette archive est la source de vérité.**
- **Ne pas pousser sur GitHub** sans demande explicite de Mathias.

---

## 1. Présentation du produit

AfriVoix est une app web (mobile-first) de clips verticaux : fil « Pour toi », stories, messages, lives, communautés (« panneaux »), monétisation démo (cadeaux, pourboires, Premium, paiements par pays). L’identité visuelle reprend des codes TikTok (fil plein écran, pastille certifiée cyan, thèmes clair/sombre).

Ce n’est **pas** encore une prod monétisée réelle : les paiements (MoMo, PayPal, crypto, etc.) sont en **mode démo / sandbox** (crédits virtuels). L’hébergement cible est un **VPS Contabo** avec une URL fixe. Jusqu’ici, les démos ont souvent tourné derrière un **tunnel Cloudflare** (`*.trycloudflare.com`) — ces liens meurent et changent, d’où cette archive + le souhait d’une URL stable.

---

## 2. Stack

| Couche | Techno |
|--------|--------|
| App | **Next.js 14.2** (App Router) + **React 18** + **TypeScript** |
| Styles | **Tailwind CSS 3** + `src/app/globals.css` (tokens + remaps thème clair) |
| Données | **Prisma 5** + **SQLite** (`DATABASE_URL=file:./dev.db`, relatif au dossier `prisma/`) |
| Auth | Cookies de session **JWT** (`jose`), cookie `afrivoix_session`, mots de passe **bcrypt**. OAuth Google optionnel. Inscription e-mail **ou** téléphone. |
| Médias | Fichiers locaux sous `public/uploads/`, servis via rewrite middleware → `/api/media/...` (pas le cache statique Next). |
| Messages | Polling HTTP ; chiffrement AES-256-GCM optionnel au repos (`MESSAGES_ENCRYPTION_KEY`). |
| i18n | `src/lib/i18n.tsx` — **fr, en, es, de, zh**. |

Prérequis : **Node.js 18+** (testé aussi avec Node 20). `ffmpeg` / `ffprobe` est **optionnel** (durée des vidéos : le client envoie souvent la durée ; ffprobe n’est qu’un fallback).

Il n’y a **pas** de dossier `prisma/migrations/`. Le schéma est appliqué avec **`prisma db push`** (pas `prisma migrate`). `npm install` lance déjà `prisma generate` via le script `postinstall`.

---

## 3. Arborescence clé

```
afrivoix/
├── HANDOFF.md              ← ce fichier
├── .env.example            ← noms de variables, sans secrets
├── package.json            ← nom npm : "afrivoix"
├── next.config.mjs         ← bodySizeLimit 100 Mo, compress, pas de X-Powered-By
├── prisma/
│   ├── schema.prisma       ← modèles (User, Video, Comment, Message, Live, Community, Post, …)
│   └── seed.ts             ← comptes démo + vidéos d’exemple (téléchargées au seed)
├── public/
│   ├── brand/              ← logo et icônes officielles
│   └── uploads/            ← médias utilisateur (vide dans cette archive, avec .gitkeep)
├── scripts/                ← seed-payments, tests fil audio, smoke viewers
├── src/
│   ├── middleware.ts       ← /uploads/* → /api/media/* (Range 206, pas de cache stale)
│   ├── app/                ← pages App Router + routes API
│   ├── components/         ← UI (VideoFeed, VideoCard, AuthForm, Studio, …)
│   └── lib/                ← auth, feed, i18n, payments, theme, audio-unlock, serve-upload, …
└── tailwind.config.ts
```

### Pages (`src/app/`)

| Route | Rôle |
|-------|------|
| `/` et `/fil` | Fil vertical « Pour toi » |
| `/amis` | Fil abonnements / amis |
| `/connexion` `/inscription` | Auth |
| `/profil/[username]` | Profil, grille, édition, partage |
| `/messages` `/messages/[username]` | DM |
| `/live/[id]` | Salle live |
| `/communautes` `/communaute/[slug]` | Communautés / panneaux |
| `/playlists` `/playlists/[id]` | Playlists |
| `/studio` `/statistiques` | Studio créateur + analytics |
| `/solde` `/pro` `/parametres/paiements` | Portefeuille, Premium, moyens de paiement |
| `/admin` `/admin/paiements` | Back-office (réservé `isAdmin`) |
| `/afripulse` | AfriPulse |
| `/voix-du-jour` | Voix du jour |
| `/recherche` `/activite` `/historique` | Recherche, activité, historique de visionnage |
| `/parametres` (compte, bloqués, QR) | Réglages |
| `/a-propos` `/cgu` `/confidentialite` `/aide` | Pages légales + centre d’aide |
| `/telecharger` | Page téléchargement |

### Librairies utiles (`src/lib/`)

- `auth.ts` — session JWT, cookie, Google, `AUTH_SECRET` obligatoire.
- `feed.ts` — ranking « Pour toi » (voir formule plus bas).
- `audio-unlock.ts` — déblocage son de session (TikTok-like, `sessionStorage`).
- `serve-upload.ts` — service des fichiers avec **Range / HTTP 206**.
- `theme.ts` — thème clair/sombre (cookie + localStorage `afrivoix_theme`).
- `i18n.tsx` — traductions UI.
- `payments.ts` / `payments-server.ts` — providers par pays (démo).
- `gifts.ts` / `wallet.ts` — cadeaux et portefeuille virtuel.
- `limits.ts` — plafonds (100 Mo, 8 min vidéo, 3 min story, 60 s commentaire/panneau, âge 13+, bio 250, etc.).
- `uploads.ts`, `media-edit.ts`, `duration.ts` — stockage et édition média.

---

## 4. Fonctionnalités déjà en place

Vérifiées dans le code au moment de cette archive :

- **Fil vertical** « Pour toi » (intersection observer, snap, pages de 8) + fil Amis.
- **Autoplay** : une seule carte **active** ; le son est débloqué au 1er geste sur le **scroller du fil** (pas sur tout le `document`). Ensuite le son peut suivre au scroll dans la même session. Une seule vidéo **audible** à la fois — les voisines restent en pause ou muettes.
- **Upload / édition vidéo** : caméra photo/vidéo + effets, trim vidéo, volume original + piste son, trim audio, couverture (cover), overlays texte, sous-titres, légende, hashtags, label contenu IA, option « abonnés Premium only », autorisation de téléchargement.
- **Interactions** : likes, commentaires (média jusqu’à 60 s), likes de commentaires, reposts, favoris (bookmarks), « pas intéressé », pin (max 3), boost payant démo, signalement, téléchargement.
- **Stories** : photo/vidéo (3 min), commentaires, réactions emoji, vues.
- **Messages privés** : fils, pièces, polling, chiffrement optionnel au repos, demandes DM.
- **Live** : création de salle, commentaires, likes (pas un vrai transcode RTMP — démo in-app).
- **Communautés / panneaux** : création, rejoindre, posts (y compris vidéo courte 60 s), likes, commentaires.
- **Posts texte** (modèle `Post` + images) distincts des clips.
- **Playlists** : créer, ajouter des vidéos.
- **Cadeaux** (catalogue cœur, rose, feu, etc., commission plateforme 10 %) et **pourboires** (`/api/tips`).
- **Premium / Pro** : essai, abonnement créateur, badge.
- **Paiements par pays** (démo) : MTN Money, Moov, Orange Money, Wave, PayPal, crypto — ex. BJ, CI, SN, NG, GH, ML, NE, TG, BF + PayPal/crypto globaux. Config seedée. Admin `/admin/paiements`.
- **Portefeuille** `/solde` (crédits virtuels ; seed : demo = 10,00 €, alice = 5,00 €).
- **Admin** `/admin` : rôles admin/modo, statuts ACTIVE | SUSPENDED | BANNED, signalements, journal `AdminAction`, tickets d’aide.
- **Badges vérifiés** : pastille cyan + coche à côté du `@` (`VerifiedBadge`, champs `isVerified` / `isPro`).
- **Thèmes clair / sombre** : défaut = clair. En thème clair, beaucoup de classes TikTok (`text-white`, `bg-black`, etc.) sont **remappées** dans `globals.css`. Les surfaces vidéo/live doivent garder `.force-dark` pour rester lisibles sur fond noir.
- **i18n** fr / en / es / de / zh (sélecteur dans les paramètres).
- **AfriPulse** (`/afripulse`) et **Voix du jour**.
- **Studio** créateur + dashboard analytics (`/studio`, `/statistiques`).
- **Recherche** (utilisateurs, hashtags `#tag`, mentions `@`).
- **Blocage** d’utilisateurs, centre d’activité, historique de visionnage, QR profil, liens bio (max 3).
- **Auth** : e-mail ou téléphone, mot de passe, Google OAuth, OTP e-mail optionnel (sans SMTP = code loggé en console).
- **Pages légales** : À propos, CGU, confidentialité, aide (contraste corrigé en thème clair).
- **Hashtags** parsés depuis la légende. Formule de ranking documentée dans `src/lib/feed.ts`.
- **Rate limiting** login/register/tips ; logs sanitizés (`safe-log.ts`).

### Formule « Pour toi » (`src/lib/feed.ts`)

`likes + comments*2 + bookmarks + recentWatchBoost + followAffinity + hashtagAffinity + paidBoost + recencyBonus`

Pool de candidats avant page : 80.

---

## 5. Installation pas à pas

Dans un dossier propre (après dézippage) :

```bash
cd afrivoix          # ou le nom du dossier extrait
cp .env.example .env
# Éditer .env — voir section 6. AUTH_SECRET est obligatoire (min. 32 caractères).
# PAS de guillemets autour des valeurs.

npm install
npx prisma generate          # déjà lancé par postinstall, mais à refaire si besoin
npx prisma db push           # PAS de prisma/migrations : on pousse le schéma vers SQLite
npm run db:seed              # ou : npx tsx prisma/seed.ts
                             # télécharge des MP4 d’exemple (réseau requis) vers public/uploads/

npm run build
npm run start -- -p 3001     # production locale, port 3001 (souvent utilisé avec le tunnel)
```

En développement : `npm run dev` (port 3000 par défaut). Pour forcer le port : `npx next dev -p 3001`.

Scripts utiles : `npm run db:push`, `npm run db:seed`, `npm run db:setup` (push + seed).

Le seed **échoue ou reste incomplet sans réseau** (il télécharge des samples depuis samplelib / test-videos / picsum). Relancer `npm run db:seed` suffit : les fichiers déjà présents ne sont pas re-téléchargés.

Ouvrir : `http://localhost:3001` (ou le port choisi). En prod, `APP_URL` doit être en **https://**.

---

## 6. Variables d’environnement

Voir `.env.example`. **Noms seulement ci-dessous — jamais de vraies valeurs dans le dépôt ni dans cette archive.**

### Obligatoires

| Nom | Rôle |
|-----|------|
| `DATABASE_URL` | SQLite Prisma, typiquement `file:./dev.db` (chemin relatif à `prisma/`) |
| `AUTH_SECRET` | Signature des JWT (min. 32 caractères, aléatoire) |
| `APP_URL` | URL publique de l’app, **sans slash final**. En local : `http://localhost:3001`. En démo tunnel / prod : l’URL HTTPS exacte. |
| `NEXT_PUBLIC_APP_URL` | Même valeur que `APP_URL` (exposée au client) |

### Optionnelles

| Nom | Rôle |
|-----|------|
| `GOOGLE_CLIENT_ID` / `GOOGLE_CLIENT_SECRET` | OAuth Google (« Continuer avec Google ») |
| `MESSAGES_ENCRYPTION_KEY` | Chiffrement AES-256-GCM des **nouveaux** DM (min. 16 caractères). Les anciens messages plaintext restent lisibles. |
| `SMTP_HOST` `SMTP_PORT` `SMTP_USER` `SMTP_PASS` `SMTP_FROM` | OTP e-mail. Si vide : codes uniquement en console. |
| Clés MTN / Orange / Moov / Wave / PayPal / crypto / Stripe | **Placeholders futurs** — non branchés (mode démo). |

### Règles critiques

1. **Pas de guillemets** autour des valeurs dans `.env` (`AUTH_SECRET=abc...` et non `AUTH_SECRET="abc..."`). Des guillemets se retrouvent parfois *dans* la valeur et cassent JWT / OAuth.
2. `APP_URL` et `NEXT_PUBLIC_APP_URL` = l’URL publique **exacte**, sans `/` final.
3. URI de redirection Google OAuth (**exacte**) : `<APP_URL>/api/auth/google/callback`  
   Exemple local : `http://localhost:3001/api/auth/google/callback`  
   Exemple tunnel : `https://xxxxx.trycloudflare.com/api/auth/google/callback`
4. À chaque **nouveau tunnel Cloudflare**, mettre à jour : `.env` (`APP_URL`, `NEXT_PUBLIC_APP_URL`), redémarrer le serveur, et ajouter origine + redirect dans [Google Cloud Console](https://console.cloud.google.com/apis/credentials) (client OAuth type Application Web). Sinon : `redirect_uri_mismatch`.
5. Ne jamais commiter `.env`, `*.db`, ni `public/uploads/` (contenu utilisateur).
6. En production : HTTPS, cookie de session `secure` (voir `sessionCookieSecure()` dans `src/lib/auth.ts` ; les hôtes `trycloudflare.com` sont traités comme HTTPS).

---

## 7. Comptes démo (créés par le seed)

Mot de passe commun : **`demo1234`**.

| E-mail | Pseudo | Notes |
|--------|--------|-------|
| demo@afrivoix.local | demo | Compte principal, vérifié, pays SN, solde 10,00 € (1000 centimes) |
| alice@afrivoix.local | alice | Vérifiée, pays CI, solde 5,00 € |
| bob@afrivoix.local | bob | Pays CM |
| charlie@afrivoix.local | charlie | Pays NG — utile pour tester les demandes de DM |
| admin@afrivoix.local | admin | **isAdmin** + **isModerator** + vérifié, pays SN → accès `/admin` |

Le seed migre aussi d’éventuelles adresses héritées `@cliptok.local` vers `@afrivoix.local`.

---

## 8. Pièges connus (à ne pas recasser)

### Son du fil / autoplay

- Les navigateurs **bloquent** l’autoplay avec son tant qu’il n’y a pas eu un geste utilisateur.
- Flux voulu : 1er tap **sur la vidéo / le scroller du fil** débloque le son **sans mettre en pause** ; les taps suivants = pause/play. Si le son a déjà été débloqué dans la session (`sessionStorage` clé `afrivoix_audio_unlocked`), il peut reprendre au scroll.
- **Une seule vidéo audible à la fois.** L’événement `afrivoix-force-sound` ne doit faire jouer **que** la carte `isActive`. Ne pas lancer `play()` + unmute sur les cartes voisines (bug de « double piste » déjà corrigé).
- **NE JAMAIS** poser un listener `pointerdown` (surtout en `capture`) au niveau **`document`** pour débloquer le son. Ça re-rendait React avant le clic et **cassait les menus / Paramètres** (boutons « morts »). Le déblocage se fait uniquement sur le **conteneur du fil** (`VideoFeed`, `containerRef`) : `pointerdown` / `touchstart` (geste avec activation) ; `wheel` / `touchmove` ne font que poser le flag de session (sans forcer le son, les navigateurs refuseraient).
- Fichiers concernés : `src/lib/audio-unlock.ts`, `src/components/VideoFeed.tsx`, `src/components/VideoCard.tsx`. Un test headless existe : `scripts/test-feed-audio.mjs` (attendu : exactement 1 vidéo avec son après clic, puis après scroll).

### Thème clair et textes illisibles

- Beaucoup de composants utilisent encore des classes « dark TikTok » (`text-white`, `text-white/80`, `bg-black`, …).
- `src/app/globals.css` **remappe** ces classes en thème clair (`html:not(.dark)`), y compris les opacités (`text-white/95` … `/30`) — sinon textes « fantômes » sur fond clair (pages À propos / CGU / confidentialité).
- Les lecteurs vidéo, lives et overlays sombres doivent porter la classe **`.force-dark`** pour **échapper** au remap et rester blancs sur noir.

### Uploads et HTTP Range

- Ne pas servir `public/uploads` comme fichiers statiques Next (cache : un fichier écrit après le boot renvoyait 404).
- `src/middleware.ts` réécrit `/uploads/:path*` vers `/api/media/:path*`.
- `src/lib/serve-upload.ts` implémente **`Accept-Ranges`** et les réponses **206 Partial Content** (indispensable pour le seek / lecture des MP4). Un Range invalide → 416.

### Autres

- Plafonds dans `src/lib/limits.ts` et `next.config.mjs` (`bodySizeLimit: "100mb"`).
- Âge minimum 13 ans à l’inscription.
- SQLite convient à la démo ; pour une vraie charge sur Contabo, prévoir plus tard un passage (Postgres, etc.) — ne pas le faire sans accord.
- `npm run start -- -p 3001` : le `--` est nécessaire pour passer `-p` à Next.

---

## 9. Déploiement

### Tunnel Cloudflare (démo temporaire)

Historiquement : `next start -p 3001` + `cloudflared tunnel --url http://127.0.0.1:3001`.  
Le sous-domaine `*.trycloudflare.com` **change et meurt** (inactivité, redémarrage). À chaque nouveau lien :

1. Mettre `APP_URL` et `NEXT_PUBLIC_APP_URL` sur la nouvelle URL (sans `/` final).
2. Redémarrer Next.
3. Ajouter l’origine et le redirect Google : `<URL>/api/auth/google/callback`.

Ne pas laisser d’ancienne URL tunnel dans `.env.example` ou le README comme si elle était encore valide.

### VPS Contabo (objectif)

Mathias prévoit un **VPS Contabo** (IP + accès SSH) pour une **URL fixe** (plus de lien qui casse). Quand les accès arriveront :

- Installer Node 18+, éventuellement un reverse-proxy (Caddy / nginx) avec TLS.
- Poser le code, `.env` (HTTPS, `AUTH_SECRET` fort, `APP_URL` du domaine), `npm install`, `prisma generate`, `db push`, seed si besoin, `npm run build`, process manager (`systemd` ou similaire), `npm run start` derrière le proxy.
- Ouvrir le port 443 uniquement vers le proxy ; ne pas exposer SQLite ni `.env`.
- Mettre à jour une seule fois le client Google OAuth avec le domaine définitif.

Ne pas déployer et ne pas pousser sur GitHub sans demande explicite.

---

## 10. Travail local non poussé (au moment de l’archive)

Branche `main` alignée en **commits** avec `origin/main`, mais le **working tree** contenait des changements **non commités**, inclus dans cette archive, notamment :

- Correctif son du fil : plus de listener document, une seule vidéo audible (`audio-unlock.ts`, `VideoFeed.tsx`, `VideoCard.tsx`).
- Contraste des pages légales / thème clair (`globals.css`, `a-propos`, `cgu`, `confidentialite`, `aide`).
- Service uploads Range 206, ajustements OAuth Google, auth, feed, limites, commentaires, réglages, etc.
- Script de test `scripts/test-feed-audio.mjs`.

GitHub peut donc être **en retard** sur cette archive. Reprendre à partir du zip, pas seulement d’un `git clone`.

---

## 11. Conseils pour l’IA qui reprend

1. Travailler en français avec Mathias ; ne pas changer l’orthographe **AfriVoix**.
2. Avant de « corriger » le son ou les clics, relire la section 8 — ces bugs ont déjà été douloureux.
3. Tester soi-même (navigateur, pas seulement un test headless) avant de renvoyer un lien de démo : fil (son + une seule piste), Paramètres / menus cliquables, pages légales en thème clair, upload, login démo.
4. Ne pas committer de secrets, de `dev.db`, ni le contenu de `public/uploads/`.
5. Ne pas pousser sur GitHub, n’envoyer d’e-mail, ne rien déployer en prod sans accord.
6. Si tu ajoutes des classes `text-white` hors lecteur vidéo, vérifie le thème clair (ou utilise les tokens CSS `--foreground`, ou `.force-dark` à bon escient).
