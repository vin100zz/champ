# Fabrique js/joueurs.js : l'effectif de chaque équipe de js/competitions.js,
# tiré des données de fmastra (data/players.csv). Sert au tirage des buteurs.
#
# Lancer depuis le dossier champ, après un changement d'équipes :
#   python outils/joueurs.py C:\V\repos\fmastra\data\players.csv

import csv
import json
import re
import sys
from collections import defaultdict
from pathlib import Path

CHAMP = Path(__file__).resolve().parent.parent

# nom dans champ -> nom du club dans fmastra
CLUBS = {
    "Paris SG": "Paris Saint-Germain", "Real Madrid": "Real Madrid C.F.", "Bayern": "FC Bayern München",
    "Barcelone": "F.C. Barcelona", "Man City": "Manchester City", "Inter Milan": "F.C. Internazionale Milano",
    "Atletico": "Club Atlético de Madrid", "Bor. Dortmund": "Borussia Dortmund", "Naples": "S.S.C. Napoli",
    "Man United": "Manchester United", "Sporting": "Sporting Clube de Portugal", "RB Leipzig": "RasenBallsport Leipzig",
    "Côme": "Como 1907", "Porto": "Futebol Clube do Porto", "Villarreal": "Villarreal C.F.",
    "Betis Séville": "Real Betis Balompié", "AS Rome": "A.S. Roma", "Stuttgart": "VfB Stuttgart", "Lille": "LOSC Lille",
    "Galatasaray": "Galatasaray A.Ş.", "Fenerbahçe": "Fenerbahçe A.Ş.", "Lens": "RC Lens", "Club Bruges": "Club Brugge KV",
    "Shakhtar": "Shakhtar Donetsk", "Feyenoord": "Feyenoord Rotterdam", "Bodø/Glimt": "FK Bodø/Glimt",
    "LASK": "Linzer ASK", "Viking": "Viking FK", "AEK Athènes": "AEK Athens", "Slavia Prague": "SK Slavia Praha",
    "Slovan Bratislava": "ŠK Slovan Bratislava", "Sabah": "Sabah Futbol Klubu",
    "Angers": "Angers SCO", "Auxerre": "AJ Auxerre", "Brest": "Stade Brestois 29", "Le Havre": "Havre AC",
    "Le Mans": "Le Mans FC", "Lorient": "FC Lorient", "Lyon": "Olympique Lyonnais", "Marseille": "Olympique de Marseille",
    "Monaco": "AS Monaco", "Nice": "OGC Nice", "Rennes": "Stade Rennais FC", "Strasbourg": "RC Strasbourg Alsace",
    "Toulouse": "Toulouse FC", "Troyes": "ESTAC Troyes",
}

# nom dans champ -> nationalité dans fmastra (quand ils diffèrent)
NATIONS = {
    "Irlande Nd": "Irlande du Nord", "Rép. Tchèque": "République tchèque", "Bosnie": "Bosnie-Herzégovine",
    "Macédoine": "Macédoine du Nord", "Nlle-Zélande": "Nouvelle-Zélande", "USA": "États-Unis", "St-Marin": "Saint-Marin",
}

# joueurs gardés par équipe, par poste (les gardiens ne marquent pas)
QUOTAS = {"D": 7, "M": 6, "OA": 7}

# joueurs inventés, pour les équipes sans aucun joueur dans fmastra
FICTIFS = {
    "Birmanie": [
        ["Zeya Htun", "A", 116], ["Phyo Thura", "O", 113], ["Kyaw Sithu", "M", 111], ["Naing Zarni", "O", 109],
        ["Htoo Myint", "A", 108], ["Min Yarzar", "M", 107], ["Tin Waiyan", "D", 106], ["Bo Thiha", "D", 105],
        ["Kaung Nyein", "O", 104], ["Soe Pyae", "M", 103], ["Aung Yewint", "D", 102], ["Lin Kyawswa", "A", 101],
        ["Nay Thway", "M", 100], ["Moe Arkar", "D", 99], ["Thant Zwe", "O", 98], ["Ko Paing", "D", 97],
        ["Win Hteik", "M", 96], ["Zin Myo", "D", 95], ["Khin Toe", "O", 94], ["Tun Sett", "D", 92],
    ],
}


def poste(positions):
    """D défenseur, M milieu, O milieu offensif ou ailier, A attaquant, G gardien : le poste le plus offensif."""
    p = {x.strip() for x in positions.split(",")}
    if "ST" in p:
        return "A"
    if p & {"AML", "AMR", "AMC"}:
        return "O"
    if p & {"ML", "MR", "MC"}:
        return "M"
    if "GK" in p:
        return "G"
    return "D"


def effectif(joueurs):
    joueurs = sorted(joueurs, key=lambda j: -int(j["CurrentAbility"]))
    garde = []
    for postes, nombre in QUOTAS.items():
        garde += [j for j in joueurs if poste(j["Position"]) in postes][:nombre]
    garde.sort(key=lambda j: -int(j["CurrentAbility"]))
    noms = [j["CommonName"] or j["LastName"] or j["Name"] for j in garde]
    # deux joueurs du meme nom : on ajoute l'initiale du prenom (M. Thuram, K. Thuram),
    # ou le prenom entier si l'initiale est la meme (Lautaro Martínez, Lisandro Martínez)
    for prenom in (lambda j: j["FirstName"][:1] + ".", lambda j: j["FirstName"]):
        doublons = {n for n in noms if noms.count(n) > 1}
        noms = [
            f'{prenom(j)} {j["CommonName"] or j["LastName"] or j["Name"]}' if n in doublons and j["FirstName"] else n
            for j, n in zip(garde, noms)
        ]
    return [[n, poste(j["Position"]), int(j["CurrentAbility"])] for j, n in zip(garde, noms)]


def main(chemin_csv):
    par_club, par_nation = defaultdict(list), defaultdict(list)
    with open(chemin_csv, encoding="utf-8-sig") as f:
        for j in csv.DictReader(f, delimiter=";"):
            par_club[j["Club"]].append(j)
            par_nation[j["Nation"].split(" / ")[0]].append(j)

    source = (CHAMP / "js" / "competitions.js").read_text(encoding="utf-8")
    source = re.sub(r"/\*.*?\*/", "", source, flags=re.S)  # equipes en commentaire ignorees
    equipes = {}
    for nom, flag in re.findall(r'new Equipe\("([^"]+)", \d+(?:, \'([A-Z-]+)\')?', source):
        if flag:
            equipes[nom] = effectif(par_nation[NATIONS.get(nom, nom)])
        else:
            equipes[nom] = effectif(par_club[CLUBS.get(nom, nom)])
        equipes[nom] = equipes[nom] or FICTIFS.get(nom, [])

    lignes = [
        "// Fabriqué par outils/joueurs.py à partir de fmastra (data/players.csv) : ne pas modifier à la main.",
        "// Par équipe : [nom, poste, niveau]. Poste : D défenseur, M milieu, O milieu offensif ou ailier, A attaquant.",
        "var JOUEURS = {",
    ]
    lignes += [f"  {json.dumps(nom, ensure_ascii=False)}: {json.dumps(eff, ensure_ascii=False, separators=(',', ':'))}," for nom, eff in sorted(equipes.items())]
    lignes[-1] = lignes[-1].rstrip(",")
    lignes.append("};")
    (CHAMP / "js" / "joueurs.js").write_text("\n".join(lignes) + "\n", encoding="utf-8")

    for nom, eff in sorted(equipes.items(), key=lambda x: len(x[1])):
        if len(eff) < 11:
            print(f"Peu de joueurs pour {nom} : {len(eff)}")
    print(f"{len(equipes)} équipes écrites dans js/joueurs.js")


if __name__ == "__main__":
    sys.stdout.reconfigure(encoding="utf-8")
    main(sys.argv[1])
