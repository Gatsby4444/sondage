# Mise en ligne — The Social Reset (NeoVibe)

Site statique (HTML/CSS/JS) avec **Supabase** pour centraliser les réponses et
**Vercel** pour l'hébergement. Suis les étapes dans l'ordre.

> Tant que tu n'as pas rempli `supabase-config.js`, le site tourne en mode
> **local** (chaque réponse reste dans le navigateur du répondant). Une fois
> Supabase branché, toutes les réponses arrivent au même endroit.

---

## 1. Créer le projet Supabase (gratuit)

1. Va sur https://supabase.com → **Sign in** → **New project**.
2. Donne un nom, un mot de passe de base de données (garde-le), choisis une
   région proche de tes répondants. Attends ~2 min que le projet démarre.

## 2. Créer la table et les règles de sécurité

1. Dans le projet : menu de gauche → **SQL Editor** → **New query**.
2. Ouvre le fichier **`supabase_setup.sql`** (fourni dans ce dossier), copie tout
   son contenu, colle-le dans l'éditeur, puis clique **Run**.
3. Tu dois voir « Success ». Cela crée la table `responses`, active la sécurité
   (RLS) et les fonctions anti-spam.

## 3. Créer ton compte admin

1. Menu de gauche → **Authentication** → **Users** → **Add user**.
2. Saisis un **email** et un **mot de passe** (ce seront tes identifiants admin).
3. Coche **Auto Confirm User** puis valide.

> C'est ce compte qui pourra lire et supprimer les réponses sur `/admin.html`.
> La clé publique exposée dans le site ne permet PAS de lire/supprimer.

## 4. Récupérer tes clés et les coller dans le code

1. Menu de gauche → **Project Settings** (roue dentée) → **API**.
2. Copie :
   - **Project URL** → variable `SUPABASE_URL`
   - **Project API keys → `anon` `public`** → variable `SUPABASE_ANON_KEY`
3. Ouvre **`supabase-config.js`** et colle ces deux valeurs entre les guillemets :

   ```js
   const SUPABASE_URL = "https://TON-REF.supabase.co";
   const SUPABASE_ANON_KEY = "eyJhbGciOi...";
   ```

> ⚠️ N'utilise JAMAIS la clé `service_role` ici. Seule la clé **anon/public**
> doit aller dans le code (elle est conçue pour être publique).

## 5. (Optionnel) Tester en local avant de déployer

```powershell
python -m http.server 8000
```
Ouvre http://localhost:8000 , fais un sondage, puis connecte-toi sur
http://localhost:8000/admin.html avec ton email + mot de passe admin.

> Pour refaire le sondage pendant tes tests : ouvre une fenêtre de navigation
> privée, ou efface les cookies + localStorage du site (DevTools → Application →
> Clear site data).

---

## 6. Déployer sur Vercel

### Option A — En ligne de commande (le plus rapide, sans Git)

```powershell
npm install -g vercel
vercel login           # suis le lien d'authentification
vercel                 # déploiement de test ; accepte les valeurs par défaut
vercel --prod          # déploiement en production → te donne l'URL finale
```
À la question du framework, choisis **Other** ; laisse **Build Command** vide et
**Output Directory** sur la racine (`.`).

### Option B — Via GitHub (déploiement auto à chaque modif)

1. Crée un dépôt GitHub et pousse le contenu de ce dossier.
2. Sur https://vercel.com → **Add New… → Project** → importe le dépôt.
3. **Framework Preset : Other**, Build Command vide, Output Directory `.`.
4. **Deploy**. À chaque `git push`, Vercel redéploie tout seul.

> Le fichier `supabase-config.js` est déployé tel quel (avec la clé anon
> publique) — c'est normal et sans danger.

---

## 7. Vérifier que tout marche

1. Ouvre l'URL Vercel → fais un sondage complet.
2. Dans Supabase → **Table Editor → responses** : ta réponse doit apparaître.
3. Ouvre `…/admin.html`, connecte-toi : tu vois toutes les réponses, l'analyse
   par question, et tu peux exporter (Markdown / JSON / CSV) et supprimer.

## Dépannage rapide

| Symptôme | Cause probable | Solution |
|---|---|---|
| « Une erreur est survenue à l'enregistrement » | clés Supabase absentes/fausses, ou SQL non exécuté | revérifie l'étape 2 et l'étape 4 |
| Admin : « Invalid login credentials » | utilisateur admin non créé / non confirmé | refais l'étape 3 (coche Auto Confirm) |
| Admin connecté mais 0 réponse alors qu'il y en a | les réponses étaient en mode local (avant Supabase) | elles restent dans l'ancien navigateur ; les nouvelles vont dans Supabase |
| « Tu as déjà participé » pendant tes tests | cookie/fingerprint déjà enregistré | navigation privée ou Clear site data |
