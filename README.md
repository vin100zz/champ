<a href="https://vin100zz.github.io/champ/"><img src="docs/affiche.jpg" alt="Simulateur foot" width="100%"></a>

# Simulateur foot

Simule des compétitions de football, match par match ou d'un coup : Coupe du Monde, Euro, Ligue des Champions et Ligue 1.

Pensé pour téléphone. Sur Android, dans Chrome, menu ⋮ puis « Installer l'application » : elle marche ensuite hors ligne.

## Fichiers

| Fichier | Rôle |
| --- | --- |
| `js/competitions.js` | Équipes et niveaux : c'est ici qu'on ajuste une équipe |
| `js/tournoi.js` | Groupes, classement, phase finale, tirage au sort |
| `js/score.js` | Calcul du score d'un match |
| `js/buteurs.js` | Tirage des buteurs, selon le poste et le niveau |
| `js/joueurs.js` | Effectif de chaque équipe, fabriqué par `outils/joueurs.py` |
| `outils/joueurs.py` | Refait `js/joueurs.js` depuis les données de fmastra, après un changement d'équipes : `python outils/joueurs.py C:\V\repos\fmastra\data\players.csv` |
| `js/controllers.js` | L'écran |
| `css/app.css` | Le style |
| `img/` | Logos des compétitions et icônes |
| `lib/` | Code externe : AngularJS 1.0 et les drapeaux freakflags |
| `sw.js`, `manifest.json` | Appli installable et hors ligne |

Une modification publiée s'affiche dès l'ouverture suivante avec connexion, et au retour dans l'appli restée ouverte (sur l'écran de choix de la compétition, pour ne pas perdre une compétition en cours). Hors connexion, ou si le réseau tarde plus de quatre secondes, l'appli démarre sur sa copie.

Pour ajouter un fichier au site, l'ajouter aussi à la liste `FICHIERS` de `sw.js`, pour qu'il soit disponible hors ligne. Il n'y a pas de version à changer.
