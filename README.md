# Simulateur foot

Simule des compétitions de football, match par match ou d'un coup : Coupe du Monde, Euro, Ligue des Champions et Ligue 1.

**Jouer : https://vin100zz.github.io/champ/**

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

Pour ajouter un fichier au site, l'ajouter aussi à la liste `FICHIERS` de `sw.js` et changer le nom de `CACHE`.
