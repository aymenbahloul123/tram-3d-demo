# Tram 3D — PWA de simulation académique

Prototype pédagogique indépendant pour étudier les transformations CSS 3D, la gestion des interactions tactiles et les Progressive Web Apps. Il n'est pas un titre de transport et n'est pas affilié à SETRAM.

Le design est inspiré des sept captures fournies : palette bleu/turquoise, proportions de carte, recto/verso, inscriptions françaises et arabes et logo SETRAM extrait de la capture pour référence visuelle. Le profil est fictif, le QR contient uniquement la phrase de démonstration et les deux faces portent une mention permanente « DÉMO ACADÉMIQUE · NON VALABLE POUR LE TRANSPORT ». La date 17-12-2027 est une donnée de simulation, sans effet sur un abonnement réel. Aucune photo personnelle ou QR original ne figure dans le projet.

## 1. Tester sur Windows

1. Extraire le ZIP dans un dossier, puis ouvrir ce dossier dans l'Explorateur Windows.
2. Dans la barre d'adresse de l'Explorateur, taper `powershell`, puis Entrée.
3. Avec Python installé, exécuter :

```powershell
python -m http.server 8000
```

4. Dans Chrome, ouvrir `http://localhost:8000/`.
5. Pour arrêter le serveur, appuyer sur Ctrl+C dans PowerShell.

Un double-clic sur index.html peut afficher le prototype, mais ne permet pas d'installer une vraie PWA ni d'utiliser son service worker. Une version HTML autonome est également fournie séparément pour un aperçu sans serveur.

## 2. Déployer sur GitHub Pages (site HTTPS)

1. Se connecter à GitHub et créer un dépôt public, par exemple `tram-3d-demo`.
2. Dans le dépôt, choisir Add file > Upload files. Déposer le contenu du dossier extrait (pas le ZIP, ni un dossier parent) en conservant `assets/`. Le fichier `index.html` doit se trouver à la racine du dépôt.
3. Valider par Commit changes.
4. Ouvrir Settings > Pages. Sous Build and deployment, sélectionner Deploy from a branch, puis la branche `main` et le dossier `/ (root)`. Enregistrer.
5. Lorsque GitHub Pages indique le déploiement réussi, utiliser l'adresse HTTPS affichée dans Settings > Pages, par exemple `https://VOTRE-PSEUDO.github.io/tram-3d-demo/` (exemple, pas un site déjà publié).

Le dépôt public n'inclut pas les captures personnelles d'origine. Le logo est inclus comme référence visuelle pour un prototype indépendant ; vérifier les conditions d'utilisation de la marque avant une publication publique.

## 3. Installation sur Samsung / Android

1. Ouvrir l'adresse HTTPS dans Chrome sur le téléphone.
2. Vérifier que « Cache prêt · utilisable hors connexion » apparaît.
3. Utiliser le bouton Installer, s'il apparaît, ou le menu Chrome ⋮ > Installer l'application / Ajouter à l'écran d'accueil. Les intitulés varient selon la version du navigateur.
4. Lancer Tram 3D Démo depuis l'écran d'accueil.
5. Pour vérifier le cache, fermer l'application, activer le mode avion, puis la rouvrir. Le recto, le verso, l'horloge locale et les ressources graphiques doivent être accessibles. Le mode hors ligne dépend de la disponibilité du cache et de sa conservation par le navigateur.

Une application installée en mode standalone masque normalement la barre d'adresse du navigateur, mais les barres système Android peuvent rester visibles. Le lien public n'est pas créé par le ZIP : le déploiement est à réaliser sur un compte GitHub.

## 4. Utilisation

- Glisser horizontalement sur la carte avec le doigt ou la souris ; l'angle évolue continûment. En vue verticale, glisser verticalement.
- Retourner : tourne de 180 degrés avec une transition animée.
- Vue verticale : affiche la carte de côté comme dans les captures de référence. Le bouton permet de revenir en vue horizontale.
- Curseur : sélectionner directement un angle entre 0° et 360°.
- Réinitialiser : revient au recto le plus proche.
- Clavier : placer le focus sur la carte ; flèches pour tourner, Entrée/Espace pour retourner.
- Horloge : affichage YYYY-MM-DD HH:mm:ss, calculé à partir de l'horloge de l'appareil dans le fuseau Africa/Algiers. Elle ne certifie pas l'heure d'un serveur.

## 5. Architecture

| Fichier | Rôle |
|---|---|
| `index.html` | Structure sémantique, faces et commandes |
| `style.css` | Mise en page responsive, perspective, couleurs, reflet et transformations |
| `config.js` | Paramètres de simulation : date, fuseau, sensibilité, parallaxe, inertie |
| `script.js` | Horloge, événements Pointer, rotation, inertie, PWA |
| `manifest.json` | Nom, icônes, point d'entrée et mode standalone |
| `sw.js` | Préchargement local des ressources et repli hors ligne |
| `assets/` | Logo de référence, QR de test et icônes de démonstration |

Aucune dépendance JavaScript, aucun serveur applicatif, aucune base de données. Pas de collecte de données, de connexion à un service de transport, ni de validation de billets.

## 6. Explication technique pour une présentation

**Rotation 3D.** Le conteneur utilise `perspective: 1050px`. Le rotor utilise `transform-style: preserve-3d` et `rotateY(angle)`. Le verso est tourné de 180° par rapport au recto. `backface-visibility: hidden` empêche d'afficher une face à l'envers. La seconde orientation ajoute une rotation de 90° au cadre.

**Interaction tactile.** Les événements `pointerdown`, `pointermove`, `pointerup` et `pointercancel` capturent le doigt ou la souris. À chaque déplacement, on calcule `deltaAngle = deltaPixels × sensitivity`. L'angle peut dépasser 360° : on le normalise uniquement pour les indicateurs et les fonctions trigonométriques. Un bouton et un curseur fournissent des alternatives accessibles au glissement.

**Parallaxe.** Le décalage horizontal du logo est `maxParallax × sin(angle × π / 180)`. Des variables CSS définissent également le déplacement vertical, la rotation du logo et la position/intensité d'un reflet. Ces effets sont calculés à chaque mise à jour de l'angle, et ne proviennent ni d'une vidéo ni d'un GIF.

**Inertie.** Au relâchement, `requestAnimationFrame` poursuit la rotation à une vitesse décroissante. Le facteur de friction est ajusté selon le temps écoulé. La préférence système de réduction des animations désactive les transitions et l'inertie automatiques.

**Horloge.** `Intl.DateTimeFormat` convertit la date de l'appareil dans `Africa/Algiers` et reconstruit une chaîne stable. Le code lit l'horloge plusieurs fois par seconde pour éviter d'accumuler un retard. L'affichage reste une simulation locale.

**PWA.** Le manifeste configure le mode autonome. Le service worker précharge les fichiers dans Cache Storage à l'installation, supprime les anciennes versions de son cache à l'activation et sert les ressources locales lorsqu'elles sont en cache. Les navigations utilisent le réseau d'abord, avec repli sur `index.html` si la connexion échoue. Après une modification des fichiers, incrémenter le nom du cache dans `sw.js` avant de republier.

## 7. Vérifications réalisées et limites

- Syntaxe JavaScript contrôlée par Node.js.
- Aperçu Chromium en viewport mobile 390 × 844 : recto et verso, date de simulation, actualisation de l'heure, vue verticale, curseur, parallaxe, réinitialisation vérifiés sans erreur JavaScript.
- Navigation HTTP locale bloquée par les règles du navigateur de l'environnement de test : le service worker et l'installation Android n'ont pas été testés de bout en bout. Effectuer le test mode avion décrit ci-dessus après déploiement.
- Le design est volontairement distinct d'un titre officiel. Les avertissements permanents et le QR de test font partie intégrante de la simulation.
