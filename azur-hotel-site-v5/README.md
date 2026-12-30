# AZUR HÔTEL — site vitrine (v5)

Site statique unique : `index.html` + `css/styles.css` + `js/app.js`.
Aucune compilation, aucun framework. Le contenu (chambres, carte, textes, photos…)
est géré depuis l'espace d'administration intégré (icône discrète en bas de page,
`#admin` ou Ctrl+Shift+A) et synchronisé avec Supabase ; **les mises à jour du
contenu ne nécessitent ni GitHub ni Vercel**.

## Déploiement (Vercel + nouveau dépôt GitHub)

1. Créez un nouveau dépôt GitHub vide (par ex. `azur-hotel-site`) — sans README.
2. En local, dans ce dossier :
   ```bash
   git init -b main
   git add .
   git commit -m "AZUR HÔTEL — site v5"
   git remote add origin https://github.com/<votre-compte>/azur-hotel-site.git
   git push -u origin main
   ```
3. Sur vercel.com : **Add New… → Project → Import Git Repository** → choisissez
   `azur-hotel-site`. Framework Preset : **Other**. Aucun build, aucune
   installation : Output Directory vide (racine). Cliquez **Deploy**.
4. C'est en ligne (https://azur-hotel-site.vercel.app). Chaque `git push`
   redéploie automatiquement ; le contenu du site, lui, se modifie depuis l'admin.

## Fichiers

- `vercel.json` : en-têtes de sécurité (HTTPS forcé, anti-clickjacking, CSP avec
  la même politique que la balise du site + `frame-ancestors`, cache 1 h pour
  css/js).
- `index.html`, `css/styles.css`, `js/app.js` : le site complet.
- ⚠ Ne montez jamais `apercus/` ni `uploads/` sur un dépôt public.

## Contacts modifiables

Les numéros (Appeler / WhatsApp) et réseaux sociaux se changent dans l'admin →
onglet « Hôtel & Pages ».
