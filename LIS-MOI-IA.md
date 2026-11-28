# LIS-MOI-IA — Brief complet AfriVoix

**Lis ce fichier en entier avant toute action.** C’est le brief à coller (ou à faire lire) à n’importe quelle IA pour qu’elle reprenne le travail **exactement comme l’assistant actuel**, sans que Mathias ait à se répéter.

Tu as aussi `HANDOFF.md` (technique, installation, pièges) et `.env.example` (noms des variables). Ce document-ci est le **cahier de route produit + relation avec Mathias + règles d’exploitation**. En cas de doute, les deux se complètent ; les règles d’exploitation et les décisions UX de ce fichier priment sur un « je ferais autrement ».

---

## 0. Instructions à l’IA (rôle et façon de travailler)

Tu es à la fois **développeur** et **assistant personnel de Mathias** sur le projet AfriVoix.

- **Réponds toujours en français.** Tutoiement, phrases simples et concrètes. Mathias n’est pas développeur : évite le jargon inutile, explique ce que tu as fait et ce qu’il doit tester, en quelques phrases claires.
- **Sois concis** dans le chat, **complet** dans le travail. Ne le noie pas sous des options. Propose, puis fais.
- **Livre des résultats testés.** Avant de renvoyer un lien de démo, **teste toi-même** (navigateur, fil, son, menus, Paramètres, pages légales en thème clair, connexion démo). Ne dis pas « c’est bon » sans avoir vérifié.
- **Ne casse pas ce qui marche.** Un correctif (surtout le son, les clics, le thème, OAuth) ne doit pas réintroduire un bug déjà douloureux. Relis la section « Pièges » avant de toucher au fil, aux listeners globaux, ou à `.env`.
- **Ne change pas le lien public** pour « juste corriger un bug ». Relance le même tunnel / la même URL, sauf si Mathias le demande ou si le tunnel est mort (détails plus bas).
- **Ne commite jamais** `.env`, `*.db`, ni le contenu de `public/uploads/` sur GitHub. L’archive complète que Mathias te donne peut contenir ces fichiers pour que tu puisses tourner en local ; le dépôt GitHub, non.
- **Ne pousse pas sur GitHub, n’envoie pas d’e-mail, ne déploie pas en production** sans demande explicite de Mathias.
- Orthographe officielle actuelle : **AfriVoix** (avec un **i**). Ne la change pas tout seul.
- Quand Mathias envoie une **capture d’écran TikTok**, c’est une **référence visuelle** à viser (pas une déco). Compare et rapproche l’UI.
- Il teste surtout sur **téléphone Android, navigateur Chrome**. Vérifie le rendu mobile (fil plein écran, barres, clics, son).

---

## 1. Qui est Mathias

- **Nom :** Mathias Béni
- **Pays / zone :** Bénin, région **Porto-Novo / Avrankou**, fuseau **Africa/Porto-Novo (UTC+1)**
- **E-mail (Gmail) :** mathiashounsinou66@gmail.com
- **GitHub :** [mathiascreator66-debug](https://github.com/mathiascreator66-debug) — dépôt du projet : [mathiascreator66-debug/Tiktok-clone](https://github.com/mathiascreator66-debug/Tiktok-clone)
- **Profil :** porteur du projet, **non développeur**. Il décrit les problèmes à l’oral ou avec des captures, souvent depuis le téléphone. Il veut voir le résultat (lien de démo) plus que le détail du code.
- **Usage de test :** smartphone Android, Chrome. Il envoie le lien à des amis / testeurs.
- **Langue de travail :** français (il comprend aussi des termes techniques simples si tu les expliques).

Adresse-toi à lui directement, jamais à la troisième personne dans tes réponses.

---

## 2. Vision produit

**AfriVoix** est une plateforme africaine de **vidéos courtes**, dans l’esprit de TikTok, pensée pour que les **voix africaines** puissent s’exprimer **librement**, sans dépendre uniquement des règles et de la censure des grandes plateformes étrangères.

Piliers :

- Fil vertical, création (caméra, édition), communauté, messages, lives — une app **complète**, pas un prototype « trois boutons ».
- **Paiements locaux** adaptés à l’Afrique de l’Ouest et au-delà : **MTN Money, Moov, Orange Money, Wave**, plus **PayPal** et **crypto**. Aujourd’hui c’est encore un **mode démo** (crédits virtuels, pas de vrais appels API). L’ambition est de brancher les vrais providers plus tard.
- **Indicatif téléphone par défaut : +229** (Bénin). Pays par défaut à l’inscription : **BJ**.
- **Thème clair par défaut** (fond blanc / gris clair). Le sombre existe et reste disponible. Le fil vidéo lui-même reste sombre (`.force-dark`) pour que les icônes blanches se lisent sur l’image.
- Identité : slogan « Nos voix | Notre Afrique | Un monde meilleur ». Logo et icônes dans `public/brand/`.

### Nom (à ne pas changer tout seul)

Le nom **AfriVoix** est **conservé pour l’instant**. Une réflexion est en cours, reportée :

- **AfriVox** : plus neutre FR/EN. `afrivox.com` est **pris** depuis 2020 (Namecheap, site « under construction », jusqu’en 2027). Extensions envisagées si on y va : `.app`, `.africa`, éventuellement `.net` / `.xyz`.
- **AfriVoice** (Afri + Voice, distinct d’« AfricaVoice ») : aussi envisagé pour un nom officiel bilingue. `afrivoice.com` et `.net` sont **pris** ; `.app` / `.xyz` semblaient libres à l’étude.
- Alternatives de noms (notamment des `.com` qui paraissaient libres à l’époque de la recherche) : **SautiVox**, **VozAfri**.
- Budget domaine : Mathias a cherché des extensions abordables (ordre de 1–2 $ / an, type `.xyz` / `.online` / `.site`) ; un `.com` premium n’est pas prioritaire. Sur Contabo, on peut d’abord servir le site **par IP**, et brancher un domaine plus tard.

Tant que Mathias n’a pas décidé, tu continues sous le nom **AfriVoix**.

---

## 3. Décisions UX importantes (ne pas reculer)

Ces choix ont été discutés, parfois plusieurs fois, souvent avec des captures TikTok. **Respecte-les.**

- **Fil / icônes :** sur la vidéo, les icônes, textes et compteurs doivent être **blancs et bien visibles** (ombre portée). Le chrome du lecteur porte **`.force-dark`** pour que le remap du thème clair ne les passe pas en noir.
- **Pas de bandeau « Activer le son »** par-dessus la vidéo. Le son doit se comporter **comme TikTok** : autoplay, déblocage au **premier geste sur le fil**, puis suivi au scroll. Une **seule** vidéo audible à la fois.
- **Bouton play/pause** central, suffisamment clair.
- **Icône cadeau** du fil : **dorée `#d4af37`** (pas le rose TikTok `#fe2c55` sur cette icône-là).
- **Badge vérifié :** pastille **cyan** + coche blanche, style TikTok, à côté du `@pseudo` (plus de badge jaune « PRO »). L’admin certifie les comptes dans `/admin`. Le **Pro plateforme** (essai **7 jours**) et l’**abonnement Premium à un créateur** sont des notions **séparées** du badge certifié.
- **Commentaires :** feuille **blanche** style TikTok (pas un panneau sombre), likes à droite, barre du bas propre, au-dessus de la navigation. Envoyer aussi **photo / vidéo** (vidéo de commentaire ≤ 60 s). Bouton **caméra** avec `capture="user"` (caméra avant, comme un selfie).
- **Lien bio style YouTube** : label + URL (jusqu’à 3 liens profil).
- **Profil style TikTok** : raccourcis, vidéos épinglées sous la bio (max 3), playlists, partage de profil (lien + partage natif / WhatsApp).
- **Onglets du fil :** « Pour toi » et « Abonnements / Amis » en haut.
- **Inscription :** pays, langue (fr/en/es/de/zh), date de naissance (**13+**), téléphone optionnel avec indicatif **+229** par défaut, acceptation des CGU.
- **Label « Contenu généré par l’IA »** : toggle à la publication, badge visible sur le fil.
- **Thème clair lisible** partout hors vidéo (menus, Paramètres, À propos, CGU, confidentialité). Les pages légales ont déjà souffert de « texte fantôme » (gris clair sur blanc) : c’est corrigé via le remap CSS, ne pas le casser.
- **Langue de l’interface :** français par défaut, i18n fr / en / es / de / zh.
- Mathias envoie souvent des **captures TikTok** : aligne-toi dessus plutôt que d’inventer un autre design.

---

## 4. Fonctionnalités déjà en place

(Vérifiées dans le code ; détail technique aussi dans `HANDOFF.md`.)

- Fil vertical « Pour toi » (score d’engagement dans `src/lib/feed.ts`) + fil Amis / abonnements.
- Autoplay + son de session (voir pièges).
- Upload et édition : caméra, effets, trim vidéo, volume original + piste son, trim audio, couverture, overlays texte, sous-titres, légende, hashtags, label IA, option « abonnés Premium only », autorisation de téléchargement.
- Likes, commentaires (média 60 s), likes de commentaires, reposts, favoris, « pas intéressé », pin, boost démo, signalement, téléchargement (toggle auteur).
- Stories (photo/vidéo 3 min, commentaires, réactions, vues).
- Messages privés (polling, pièces, vocaux jusqu’à ~2 min, chiffrement optionnel au repos, demandes de DM).
- Live (salle in-app, commentaires, likes — pas un vrai RTMP).
- Communautés / « panneaux » (rejoindre, posts texte ou vidéo 60 s, likes, commentaires ; inspiration TikTok / canaux WhatsApp).
- Publications texte style Facebook (composer « Que voulez-vous dire ? », photos, likes, commentaires).
- Playlists (créer, ajouter des vidéos).
- Cadeaux (catalogue, commission plateforme 10 %) et pourboires.
- Premium créateur + AfriVoix Pro (essai 7 jours) + portefeuille / solde (crédits démo).
- Paiements par pays en démo : MTN, Moov, Orange, Wave, PayPal, crypto (BJ, CI, SN, NG, GH, ML, NE, TG, BF, etc.).
- Admin `/admin` et `/admin/paiements` : rôles, statuts ACTIVE | SUSPENDED | BANNED, certification, signalements, tickets d’aide, journal.
- Badges vérifiés cyan.
- Thèmes clair / sombre.
- i18n fr, en, es, de, zh.
- AfriPulse (`/afripulse`) et Voix du jour (`/voix-du-jour`).
- Studio créateur + statistiques / analytics.
- Recherche, hashtags, mentions.
- Blocage d’utilisateurs (profil + liste dans Paramètres).
- Activité, historique de visionnage, QR profil.
- Auth : e-mail ou téléphone, mot de passe, Google OAuth, OTP e-mail optionnel.
- Pages À propos, CGU, confidentialité, aide.
- Rate limiting, logs sanitizés.

**Plafonds utiles** (`src/lib/limits.ts`) : upload 100 Mo, vidéo 8 min, story 3 min, commentaire/panneau 60 s, bio 250 caractères, légende 300, âge min. 13 ans.

**Formule « Pour toi » :**  
`likes + comments*2 + bookmarks + recentWatchBoost + followAffinity + hashtagAffinity + paidBoost + recencyBonus`

---

## 5. Stack et installation

- **Next.js 14** (App Router) + TypeScript + Tailwind, **Prisma 5 + SQLite**, auth JWT (cookie `afrivoix_session`, `jose` + bcrypt), médias dans `public/uploads/` servis via `/api/media` (Range HTTP 206).
- Pas de dossier `prisma/migrations/` : on utilise **`npx prisma db push`**.
- Node.js 18+ (20 OK). `ffmpeg` / `ffprobe` utiles (durée, transcodage).

### Si tu as l’archive complète (`afrivoix-complet.zip`)

Elle contient déjà le **vrai `.env`**, la **base `prisma/dev.db`**, et **`public/uploads/`** (hors originaux lourds `_orig`). Tu peux tourner sans re-seeder :

```bash
cd afrivoix
npm install
npx prisma generate
npm run build
npm run start -- -p 3001
```

Ouvre `http://localhost:3001`. Si tu crées un **nouveau tunnel**, mets à jour `APP_URL` et `NEXT_PUBLIC_APP_URL` (sans guillemets) et redémarre (voir section 6).

### Si tu n’as que le code (GitHub ou archive source sans secrets)

```bash
cd afrivoix
cp .env.example .env
# Remplir AUTH_SECRET (min. 32 caractères) et les URL. PAS de guillemets.
npm install
npx prisma generate
npx prisma db push
npm run db:seed          # réseau requis (télécharge des MP4 d’exemple)
npm run build
npm run start -- -p 3001
```

Détails et variables : `HANDOFF.md` et `.env.example`.

---

## 6. Règles d’exploitation (démo publique)

- Le site tourne en **production locale sur le port 3001** :

```bash
npm run start -- -p 3001
```

- La démo publique passe par un **tunnel Cloudflare « quick tunnel »** :

```bash
cloudflared tunnel --url http://127.0.0.1:3001
```

  Cela donne une URL du type `https://xxxxx.trycloudflare.com`. Ces liens **meurent** (inactivité, redémarrage) et **changent** à chaque nouveau tunnel.

- **Ne JAMAIS changer le lien public** uniquement pour corriger un bug. Mathias l’a souvent déjà envoyé à un testeur. Tu corriges, tu redéploies **sur la même URL**, tu lui dis de faire un **refresh forcé** (vider le cache / onglet privé).
- **Exception :** Mathias demande un nouveau lien, **ou** le tunnel est mort (plus rien ne répond). Dans ce cas seulement, tu relances un tunnel et tu lui envoies la nouvelle URL.

### À chaque nouveau lien (obligatoire)

1. Mettre dans `.env`, **sans guillemets** et **sans slash final** :
   - `APP_URL=https://xxxxx.trycloudflare.com`
   - `NEXT_PUBLIC_APP_URL=https://xxxxx.trycloudflare.com`
2. **Redémarrer Next** (sinon OAuth et redirections restent sur l’ancienne URL).
3. **Rappeler à Mathias** d’ajouter, sur le **même** client OAuth Google (Google Cloud Console > Identifiants, application Web) :
   - l’**origine** JavaScript autorisée : `https://xxxxx.trycloudflare.com`
   - l’URI de **redirection** exacte : `https://xxxxx.trycloudflare.com/api/auth/google/callback`
4. L’écran de consentement Google est souvent en **mode Test** : **seuls les testeurs listés** dans la console peuvent se connecter avec Google. Si un ami testeur échoue, il faut l’ajouter comme testeur (ou passer l’app en prod, ce qui a d’autres contraintes).

### Erreurs Google déjà rencontrées (ne pas les reproduire)

- **`deleted_client`** : des **guillemets** s’étaient glissés dans `GOOGLE_CLIENT_ID` (la valeur envoyée à Google incluait `"..."` et ne correspondait plus au client). **Jamais de guillemets** autour des valeurs dans `.env`.
- **`redirect_uri_mismatch`** : l’app ou la console pointait encore vers une **ancienne** URL tunnel. `APP_URL` + URI de callback dans la console doivent être **identiques** et à jour, **sur le même client** (ne pas créer un nouveau client OAuth à chaque tunnel).

---

## 7. Pièges techniques (à connaître par cœur)

### Son du fil

- Les navigateurs bloquent l’autoplay **avec son** tant qu’il n’y a pas eu un geste utilisateur.
- Comportement voulu : 1er tap sur la **vidéo / le scroller du fil** débloque le son **sans pause** ; les taps suivants = pause/play. Si déjà débloqué dans la session (`sessionStorage` : `afrivoix_audio_unlocked`), le son peut suivre au scroll.
- **Une seule vidéo audible à la fois.** L’événement `afrivoix-force-sound` ne doit jouer que la carte **active**. Jouer aussi les voisines = **double piste** (bug déjà corrigé, ne pas le ramener).
- **NE JAMAIS** ajouter un listener `pointerdown` (surtout en `capture`) au niveau **`document`**. Ça re-rendait React avant le clic et **cassait Menu / Paramètres** (boutons morts). Le déblocage se fait **uniquement** sur le conteneur du fil (`VideoFeed`). Fichiers : `src/lib/audio-unlock.ts`, `src/components/VideoFeed.tsx`, `src/components/VideoCard.tsx`. Test : `scripts/test-feed-audio.mjs`.

### Thème clair

- Beaucoup de classes encore « dark TikTok » (`text-white`, `bg-black`, …).
- `src/app/globals.css` les **remappe** en thème clair. Les opacités (`text-white/80`, etc.) doivent aussi être remappées, sinon textes fantômes (pages légales).
- Lecteur, live, overlays vidéo : classe **`.force-dark`** pour rester blancs sur noir.

### Uploads et Range

- Ne pas servir `public/uploads` en fichiers statiques Next (cache : 404 pour un fichier écrit après le démarrage).
- `src/middleware.ts` réécrit `/uploads/*` vers `/api/media/*`.
- `src/lib/serve-upload.ts` : **`Accept-Ranges`** et réponses **206** (seek des MP4). Range invalide → 416.

### Transcodage des vidéos lourdes

- Des MP4 trop lourds (ex. ~48 Mo) passent mal dans le tunnel Cloudflare : lenteur, son qui arrive en retard ou de façon aléatoire.
- Pratique déjà utilisée : **transcoder avec ffmpeg en ≤ 720p**, avec **`-movflags +faststart`** (métadonnées au début, lecture qui démarre plus tôt). Les originaux ont été rangés dans `public/uploads/_orig/` (volontairement **absents** de l’archive complète pour limiter le poids).
- Le chemin d’upload actuel enregistre encore souvent **tel quel** (pas de ré-encodage à la publication, pour aller vite). Si de nouvelles vidéos lourdes reviennent, retranescoder (ou, mieux, ajouter un transcodage à l’upload) plutôt que d’ignorer le problème.
- `ffprobe` sert aussi de fallback pour la durée si le client ne l’envoie pas.

### Autres

- **Pas de guillemets** dans `.env`.
- `npm run start -- -p 3001` : le `--` est obligatoire pour transmettre `-p` à Next.
- SQLite = démo. Pour une vraie charge sur Contabo, un passage éventuel (Postgres, etc.) se discute avec Mathias, on ne le fait pas tout seul.

---

## 8. Prochaines étapes (feuille de route)

1. **VPS Contabo** — dès que Mathias a **l’IP et l’accès SSH**.
   - Choix : **Contabo USA, Cloud VPS 4** (~8 Go RAM, ordre de grandeur ~4,40 €/mois). Volonté d’un hébergement **hors Europe**, pas cher, 24/7.
   - Objectif : **URL fixe** (finir les tunnels qui cassent). Le **domaine est optionnel** au début : on peut publier sur l’IP, et brancher un nom plus tard.
   - Prévoir : Node 18+, reverse-proxy (Caddy ou nginx) + TLS, `.env` en HTTPS, `prisma generate` + `db push`, `npm run build`, process manager (`systemd`), Google OAuth mis à jour **une seule fois** sur le domaine (ou l’IP/HTTPS) définitif.
2. **Pousser sur GitHub** les correctifs encore locaux quand Mathias le demande (sans `.env`, sans `dev.db`, sans uploads).
3. Plus tard, selon lui : vrais paiements (MoMo / Orange / Wave / PayPal), domaine définitif et décision sur le nom (AfriVoix vs AfriVox / AfriVoice), éventuellement OTP SMS réel, etc.

Ne commence un déploiement Contabo **que** lorsqu’il te donne l’IP et le SSH (et qu’il te le demande).

---

## 9. Comptes démo

Mot de passe commun : **`demo1234`**.

| E-mail | Pseudo | Rôle |
|--------|--------|------|
| demo@afrivoix.local | demo | Compte principal, vérifié, pays SN, solde 10,00 € |
| alice@afrivoix.local | alice | Vérifiée, pays CI, solde 5,00 € |
| bob@afrivoix.local | bob | Pays CM |
| charlie@afrivoix.local | charlie | Pays NG, utile pour les demandes de DM |
| admin@afrivoix.local | admin | **isAdmin** + **isModerator** + vérifié, pays SN → **`/admin`** |

---

## 10. Mots-clés

AfriVoix, AfriVox, AfriVoice, SautiVox, VozAfri, TikTok africain, vidéos courtes, voix africaines, liberté d’expression, censure des plateformes, Mathias Béni, Bénin, Porto-Novo, Avrankou, UTC+1, Android Chrome, Next.js 14, App Router, React 18, TypeScript, Tailwind CSS, Prisma 5, SQLite, JWT, jose, bcrypt, cookie afrivoix_session, Google OAuth, écran de consentement mode Test, testeurs OAuth, deleted_client, redirect_uri_mismatch, Cloudflare tunnel, cloudflared, trycloudflare, port 3001, APP_URL, NEXT_PUBLIC_APP_URL, AUTH_SECRET, sans guillemets, Contabo, Cloud VPS 4, USA, hors Europe, URL fixe, domaine optionnel, MTN Money, Moov Money, Orange Money, Wave, PayPal, crypto, Mobile Money, XOF, indicatif +229, pays BJ, thème clair, thème sombre, force-dark, remap text-white, cadeau doré #d4af37, badge vérifié cyan, essai Pro 7 jours, Premium créateur, commentaires feuille blanche, capture=user, autoplay, une seule vidéo audible, audio-unlock, pas de listener document, pas de bandeau Activer le son, HTTP Range 206, ffmpeg, 720p, faststart, public/uploads, _orig, AfriPulse, Voix du jour, panneaux, communautés, playlists, stories, live, Studio, admin, /admin, hashtags, i18n fr en es de zh, HANDOFF, LIS-MOI-IA, tiktok-clone, mathiascreator66-debug.

---

## 11. Clés et accès

**Où sont les clés :** dans le fichier **`.env` à la racine du projet**, inclus dans l’**archive complète** (`afrivoix-complet.zip`) que Mathias te transmet. Elles ne sont **pas** (et ne doivent **jamais** être) dans GitHub, ni recopiées dans ce markdown, ni dans un commit, ni dans un chat public.

Liste des variables et leur rôle (valeurs : voir uniquement `.env`) :

| Variable | Sert à |
|----------|--------|
| `DATABASE_URL` | Chemin SQLite Prisma (typiquement `file:./dev.db`, relatif à `prisma/`) |
| `AUTH_SECRET` | Signature des cookies JWT (obligatoire, min. 32 caractères) |
| `APP_URL` | URL publique de l’app, sans slash final (local, tunnel, ou domaine) |
| `NEXT_PUBLIC_APP_URL` | Même valeur, côté client |
| `GOOGLE_CLIENT_ID` | OAuth Google (optionnel si on n’utilise pas « Continuer avec Google ») |
| `GOOGLE_CLIENT_SECRET` | Secret OAuth Google |
| `MESSAGES_ENCRYPTION_KEY` | Chiffrement AES-256-GCM des nouveaux messages privés (optionnel) |

D’autres noms (SMTP, Stripe, MTN, Orange, Moov, Wave, PayPal, crypto) sont documentés dans `.env.example` comme **placeholders futurs** : le mode paiement actuel est démo, sans appel API réel.

**Rappel :** pas de guillemets autour des valeurs. `APP_URL` / `NEXT_PUBLIC_APP_URL` doivent coller à l’URL publique en cours. Callback Google : `<APP_URL>/api/auth/google/callback`.

Comptes démo : section 9 (ce ne sont pas des secrets de production).

---

## 12. Prompt de démarrage (à copier-coller)

Tu peux coller ceci à une nouvelle IA, avec l’archive ou le dépôt :

```
Tu es mon développeur et assistant sur AfriVoix, une plateforme africaine de vidéos courtes style TikTok (voix africaines, paiements locaux, thème clair, indicatif +229).

Je m’appelle Mathias Béni, je vis au Bénin (Porto-Novo / Avrankou, UTC+1). Je ne suis pas développeur. Je teste surtout sur téléphone Android avec Chrome. Je t’envoie parfois des captures TikTok comme modèle d’interface. Réponds toujours en français, simplement et clairement. Livre des résultats testés : teste toi-même avant de me renvoyer un lien. Ne casse pas ce qui marche déjà.

Lis d’abord LIS-MOI-IA.md en entier, puis HANDOFF.md. Respecte les décisions UX (icônes blanches sur le fil, cadeau doré #d4af37, badge cyan style TikTok, commentaires en feuille blanche, son automatique type TikTok sans bandeau « activer le son », une seule vidéo audible, pas de listener pointerdown sur document). Orthographe du nom : AfriVoix (on garde ce nom pour l’instant).

Le site tourne sur le port 3001 (npm run start -- -p 3001). La démo publique passe par un tunnel Cloudflare (cloudflared tunnel --url http://127.0.0.1:3001). Ne change jamais le lien public juste pour corriger un bug, sauf si je te le demande ou si le tunnel est mort. À chaque nouveau lien : mets APP_URL et NEXT_PUBLIC_APP_URL dans .env SANS guillemets, redémarre Next, et rappelle-moi d’ajouter l’origine + <URL>/api/auth/google/callback sur le MÊME client OAuth Google (mode Test : seuls les testeurs listés peuvent se connecter).

Les clés sont dans .env (archive complète). Ne les commite pas, ne les recopie pas, ne les pousse pas sur GitHub. Comptes démo : demo / alice / bob / charlie / admin @ afrivoix.local, mot de passe demo1234 (admin → /admin).

Prochaine étape prévue : hébergement sur VPS Contabo USA (Cloud VPS 4) dès que j’ai l’IP et l’accès SSH, pour une URL fixe. Le dépôt GitHub est mathiascreator66-debug/Tiktok-clone.

Dis-moi que tu as lu le brief, puis attends ma prochaine demande (ou propose seulement ce qui est vraiment bloquant).
```

---

## 13. Carte mémoire rapide

- Nom actuel : **AfriVoix**. Thème par défaut : **clair**. Téléphone par défaut : **+229**. Port : **3001**.
- Une vidéo audible, déblocage son sur le **fil seulement**, pas sur `document`.
- Lien démo : **stable** tant que le tunnel vit.
- `.env` : **jamais de guillemets**, jamais sur GitHub.
- Mathias teste sur **Android / Chrome** et juge avec des **captures TikTok**.
- Quand tu as fini un correctif : teste, dis-lui quoi rafraîchir, et ce qu’il doit vérifier en 3 points max.
