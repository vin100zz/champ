# Fabrique js/equipes.js (sélections et clubs) et js/joueurs.js (effectifs, pour les buteurs)
# à partir des données de fmastra.
#
# Lancer depuis le dossier champ :
#   python outils/donnees.py C:\\V\\repos\\fmastra

import csv
import json
import re
import sys
from collections import Counter, defaultdict
from pathlib import Path

CHAMP = Path(__file__).resolve().parent.parent

EXCLUES = {"RUS", "BLR"}  # Russie et Biélorussie

# Clubs gardés : ceux d'une réputation d'au moins REPUTATION, et dans chaque pays les MINIMUM premiers
# s'ils dépassent REPUTATION_BASSE (pour les coupes nationales à 128).
REPUTATION, REPUTATION_BASSE, MINIMUM, MAXIMUM = 3000, 2000, 128, 160
EFFECTIF = 14  # joueurs à partir desquels l'effectif d'un club compte (niveau et buteurs)
BUTEURS = 11   # joueurs de champ à partir desquels on tire des buteurs

# code FIFA -> drapeau de lib/freakflags.css
DRAPEAUX = dict(x.split(":") for x in """
AFG:AF RSA:ZA ALB:AL ALG:DZ GER:DE AND:AD ENG:GB ANG:AO AIA:AI ATG:AG KSA:SA ARG:AR ARM:AM ARU:AW AUS:AU AUT:AT AZE:AZ
BAH:BS BHR:BH BAN:BD BRB:BB BEL:BE BER:BM BHU:BT MYA:MM BOL:BO BIH:BA BOT:BW BRU:BN BRA:BR BUL:BG BFA:BF BDI:BI BLZ:BZ
BEN:BJ CAM:KH CMR:CM CAN:CA CPV:CV CAY:KY CTA:CF CHI:CL CHN:CN CYP:CY COL:CO COM:KM CGO:CG COK:CK PRK:KP KOR:KR CRC:CR
CRO:HR CUB:CU CUW:CW CIV:CI DEN:DK DJI:DJ DMA:DM UAE:AE ESP:ES EST:EE SWZ:SZ FIJ:FJ FIN:FI FRA:FR FRO:FO GAB:GA GAM:GM
GHA:GH GIB:GI GRN:GD GRE:GR GUM:GU GUA:GT GUI:GN EQG:GQ GNB:GW GUY:GY GEO:GE HAI:HT HON:HN HKG:HK HUN:HU IND:IN IDN:ID
IRQ:IQ IRN:IR IRL:IE NIR:NORTHERN-IRELAND ISL:IS ISR:IL ITA:IT JAM:JM JPN:JP JOR:JO KAZ:KZ KEN:KE KGZ:KG KVX:KOSOVO
KUW:KW LAO:LA LES:LS LVA:LV LBN:LB LBR:LR LBY:LY LIE:LI LTU:LT LUX:LU MAC:MO MKD:MK MAD:MG MAS:MY MWI:MW MDV:MV MLI:ML
MLT:MT MAR:MA MTN:MR MEX:MX MDA:MD MNG:MN MSR:MS MNE:ME MOZ:MZ NAM:NA NCA:NI NIG:NE NGA:NG NCL:NC NOR:NO NZL:NZ NEP:NP
OMA:OM UGA:UG UZB:UZ PAK:PK PLE:PS PAN:PA PNG:PG PAR:PY WAL:WALES NED:NL PHI:PH POL:PL PUR:PR POR:PT PER:PE QAT:QA COD:CD
ROU:RO RWA:RW DOM:DO CZE:CZ SKN:KN SMR:SM VIN:VC LCA:LC SOL:SB SLV:SV SAM:WS ASA:AS SRB:RS SEY:SC SLE:SL SIN:SG SVK:SK
SVN:SI SOM:SO SDN:SD SSD:SS SRI:LK SUI:CH SUR:SR SWE:SE SYR:SY STP:ST SEN:SN TJK:TJ TAH:PF TPE:TW TAN:TZ CHA:TD THA:TH
TLS:TL TOG:TG TGA:TO TRI:TT TUN:TN TKM:TM TCA:TC TUR:TR UKR:UA URU:UY VAN:VU VEN:VE VIE:VN YEM:YE ZAM:ZM ZIM:ZW
SCO:SCOTLAND EGY:EG ECU:EC ERI:ER USA:US ETH:ET MRI:MU VGB:VG VIR:VI
""".split())

# noms plus courts que ceux de fmastra
NOMS_NATIONS = {
    "NIR": "Irlande Nd", "CZE": "Rép. Tchèque", "BIH": "Bosnie", "MKD": "Macédoine", "NZL": "Nlle-Zélande", "USA": "USA",
    "SMR": "St-Marin", "CPV": "Cap-Vert", "ATG": "Antigua", "CTA": "Centrafrique", "UAE": "Émirats", "FIJ": "Fidji",
    "EQG": "Guinée éq.", "NCL": "Nlle-Calédonie", "PNG": "Papouasie", "SKN": "St-Kitts", "VIN": "St-Vincent",
    "LCA": "Ste-Lucie", "SOL": "Îles Salomon", "ASA": "Samoa amér.", "STP": "São Tomé", "TRI": "Trinité", "TCA": "Turks-et-Caïcos",
}

# nationalité dans data/players.csv, quand elle diffère du nom de data/nations.csv
NATIONALITES = {
    "République démocratique du Congo": "COD", "République tchèque": "CZE", "République dominicaine": "DOM",
    "République centrafricaine": "CTA", "Hong Kong (RP de Chine)": "HKG", "Taipei chinois (RP de Chine)": "TPE",
    "Macao (RP de Chine)": "MAC",
}

# nom du club dans fmastra -> nom affiché (les autres gardent leur nom court)
NOMS_CLUBS = {
    "Paris Saint-Germain": "Paris SG", "Real Madrid C.F.": "Real Madrid", "FC Bayern München": "Bayern",
    "F.C. Barcelona": "Barcelone", "Manchester City": "Man City", "F.C. Internazionale Milano": "Inter Milan",
    "Club Atlético de Madrid": "Atletico", "Borussia Dortmund": "Bor. Dortmund", "S.S.C. Napoli": "Naples",
    "Manchester United": "Man United", "Sporting Clube de Portugal": "Sporting", "RasenBallsport Leipzig": "RB Leipzig",
    "Como 1907": "Côme", "Futebol Clube do Porto": "Porto", "Villarreal C.F.": "Villarreal",
    "Real Betis Balompié": "Betis Séville", "A.S. Roma": "AS Rome", "VfB Stuttgart": "Stuttgart", "LOSC Lille": "Lille",
    "Galatasaray A.Ş.": "Galatasaray", "Fenerbahçe A.Ş.": "Fenerbahçe", "RC Lens": "Lens",
    "Club Brugge KV": "Club Bruges", "Shakhtar Donetsk": "Shakhtar", "Feyenoord Rotterdam": "Feyenoord",
    "FK Bodø/Glimt": "Bodø/Glimt", "Linzer ASK": "LASK", "Viking FK": "Viking", "AEK Athens": "AEK Athènes",
    "SK Slavia Praha": "Slavia Prague", "ŠK Slovan Bratislava": "Slovan Bratislava", "Sabah Futbol Klubu": "Sabah",
    "Angers SCO": "Angers", "AJ Auxerre": "Auxerre", "Stade Brestois 29": "Brest", "Havre AC": "Le Havre",
    "Le Mans FC": "Le Mans", "FC Lorient": "Lorient", "Olympique Lyonnais": "Lyon",
    "Olympique de Marseille": "Marseille", "AS Monaco": "Monaco", "OGC Nice": "Nice", "Stade Rennais FC": "Rennes",
    "RC Strasbourg Alsace": "Strasbourg", "Toulouse FC": "Toulouse", "ESTAC Troyes": "Troyes",
    "Tottenham Hotspur": "Tottenham", "Newcastle United": "Newcastle", "Atalanta Bergamasca Calcio": "Atalanta",
    "Athletic Club": "Ath. Bilbao", "Bayer 04 Leverkusen": "Leverkusen", "Eintracht Frankfurt": "Francfort",
    "Sport Lisboa e Benfica": "Benfica", "S.S. Lazio": "Lazio", "Sevilla F.C.": "Séville", "Valencia C.F.": "Valence",
    "Stade de Reims": "Reims", "AS Saint-Étienne": "Saint-Étienne",
}

# maillots corrigés : motif et couleurs (voir MOTIFS)
MAILLOTS = {
    "Paris Saint-Germain": "p 0000FF FF0000 FFFFFF", "Real Madrid C.F.": "u FFFFFF", "FC Bayern München": "u FF0000",
    "F.C. Barcelona": "s 004D98 A50044", "Arsenal": "e DB0007 FFFFFF", "Liverpool": "u FF0000",
    "Manchester City": "u ADD8E6", "F.C. Internazionale Milano": "s 0000FF 000000", "A.C. Milan": "s D00000 000000",
    "Club Atlético de Madrid": "s FFFFFF FF0000", "Borussia Dortmund": "s FFFF00 000000", "S.S.C. Napoli": "u 12A0D7",
    "Manchester United": "u DA291C", "Aston Villa": "e 670E36 95BFE5", "Sporting Clube de Portugal": "h 008057 FFFFFF",
    "RasenBallsport Leipzig": "u FFFFFF", "Como 1907": "u 1E4FA0", "Futebol Clube do Porto": "s FFFFFF 0000FF",
    "Villarreal C.F.": "u FFE667", "Real Betis Balompié": "s 0BB363 FFFFFF", "A.S. Roma": "u 8E1F2F",
    "VfB Stuttgart": "b FFFFFF E32219", "LOSC Lille": "u FF0000", "Galatasaray A.Ş.": "m FDB912 A90432",
    "Fenerbahçe A.Ş.": "s FFED00 163962", "PSV": "s ED1C24 FFFFFF", "RC Lens": "e FFE600 E2001A",
    "Club Brugge KV": "s 0000FF 000000", "Shakhtar Donetsk": "s FFA500 000000", "Feyenoord Rotterdam": "m E30613 FFFFFF",
    "FK Bodø/Glimt": "u FFE600", "Linzer ASK": "s 000000 FFFFFF", "Viking FK": "u 1A2B5F", "AEK Athens": "u F8D808",
    "SK Slavia Praha": "m E00000 FFFFFF", "ŠK Slovan Bratislava": "u 70B8F0", "Sabah Futbol Klubu": "s 000000 F870B8",
    "Celtic": "h 088820 FFFFFF",
}

# HomeKitID de fmastra -> motif : u uni, s rayures, h cerceaux, m moitiés, b bande horizontale, c bande verticale,
# d diagonale, e manches ; p : bande verticale bordée de la troisième couleur (js/generateur.js les dessine)
MOTIFS = {}
for motif, codes in {"s": [3, 12, 37, 41, 48, 55, 56], "h": [4, 13, 14, 44, 49, 51], "m": [5, 6], "b": [15, 21, 29, 30, 40, 52, 54],
                     "c": [9, 11, 16, 17, 18, 24, 33, 45, 53, 57], "d": [8, 20, 28, 38, 39, 43], "e": [2, 10, 42, 50]}.items():
    MOTIFS.update({str(code): motif for code in codes})

# joueurs gardés par équipe, par poste (les gardiens ne marquent pas)
QUOTAS = {"D": 7, "M": 6, "OA": 7}

# joueurs inventés, pour les équipes sans joueurs dans fmastra
FICTIFS = {
    "MYA": [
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


def lire(dossier, fichier):
    with open(dossier / "data" / fichier, encoding="utf-8-sig") as f:
        return list(csv.DictReader(f, delimiter=";"))


def entier(texte):
    return int(texte or 0)


def est_reserve(club, noms):
    """Équipe réserve : rattachée à un autre club, ou nommée d'après lui (Real Sociedad B, FC Bayern II, Jong Ajax)."""
    if club["MainTeamUID"] not in ("", club["UID"]) or "Castilla" in club["Name"] or club["Name"].startswith("Jong "):
        return True
    base = re.sub(r" (B|C|II|III|2|U\d+)$", "", club["ShortName"])
    return base != club["ShortName"] and base != "Willem" and any(base in n or n in base for n in noms - {club["ShortName"]} if len(n) > 3)


def maillot(club):
    if club["Name"] in MAILLOTS:
        return MAILLOTS[club["Name"]]
    couleurs = [club[f"HomeKit{c}ColorRGB"].lstrip("#") for c in ("Major", "Minor")]
    if not couleurs[0]:
        return "u 888888"
    motif = MOTIFS.get(club["HomeKitID"], "u")
    return f"{motif} {couleurs[0]}" + (f" {couleurs[1]}" if motif != "u" else "")


def tableau(nom, commentaires, lignes):
    return "\n".join([*commentaires, f"var {nom} = {{", ",\n".join(lignes), "};"]) + "\n"


def compact(valeur):
    return json.dumps(valeur, ensure_ascii=False, separators=(",", ":"))


def main(dossier):
    dossier = Path(dossier)
    config = json.loads((dossier / "config" / "nations.json").read_text(encoding="utf-8"))
    points = {n["code"]: float(n["points"]) for n in lire(dossier, "classement_fifa.csv")}
    nations = {n["code"]: n for n in lire(dossier, "nations.csv") if config.get(n["code"], {}).get("active")}
    code_de_uid = {n["NationUID"]: code for code, n in nations.items()}
    code_de_nom = {n["name"]: code for code, n in nations.items()} | NATIONALITES

    par_club, par_nation = defaultdict(list), defaultdict(list)
    for j in lire(dossier, "players.csv"):
        par_club[j["ClubUID"]].append(j)
        par_nation[code_de_nom.get(j["Nation"].split(" / ")[0])].append(j)

    joueurs = {}

    # Sélections. 50 points FIFA valent un niveau : l'écart de niveau donne alors à peu près les chances
    # de victoire de la formule de la FIFA (voir js/score.js).
    lignes_nations = []
    for code, n in sorted(nations.items(), key=lambda x: -points.get(x[0], 0)):
        if code in EXCLUES or code not in points:
            continue
        lignes_nations.append(f"  {code}: " + compact([NOMS_NATIONS.get(code, n["name"]), DRAPEAUX[code], config[code]["federation"],
                                                      round((points[code] - 1000) / 50, 1)]))
        eff = effectif(par_nation[code])
        eff = eff if len(eff) >= BUTEURS else FICTIFS.get(code)
        if eff:
            joueurs[code] = eff

    # Pays d'un club : celui de son championnat (Swansea joue en Angleterre)
    clubs = [c for c in lire(dossier, "clubs.csv") if entier(c["Reputation"]) >= REPUTATION_BASSE and c["ShortName"]
             and c["NationUID"] in code_de_uid]
    nations_division = defaultdict(Counter)
    for c in clubs:
        nations_division[c["Division"]][code_de_uid[c["NationUID"]]] += 1

    par_pays = defaultdict(list)
    for c in clubs:
        nation = code_de_uid[c["NationUID"]]
        pays = nations_division[c["Division"]].most_common(1)[0][0] if c["Division"] else nation
        if {nation, pays} & EXCLUES:
            continue
        effectif_club = sorted((entier(j["CurrentAbility"]) for j in par_club[c["UID"]]), reverse=True)[:EFFECTIF]
        # la réputation, à l'échelle des joueurs, et la moyenne des 14 meilleurs joueurs s'ils sont connus
        note = entier(c["Reputation"]) / 54.5
        if len(effectif_club) == EFFECTIF:
            note = (note + sum(effectif_club) / EFFECTIF) / 2
        par_pays[pays].append((note, c))

    lignes_clubs, nb = [], 0
    for pays, liste in sorted(par_pays.items()):
        noms = {c["ShortName"] for _, c in liste}
        liste = sorted((x for x in liste if not est_reserve(x[1], noms)), key=lambda x: -x[0])
        liste = [(note, c) for i, (note, c) in enumerate(liste) if entier(c["Reputation"]) >= REPUTATION or i < MINIMUM][:MAXIMUM]
        if not liste:
            continue
        nb += len(liste)
        clubs_js = []
        for note, c in liste:
            # niveau : 10 pour les meilleurs clubs, 3 en bas de la Ligue 1 ; dernier champ : 1 pour les clubs de Ligue 1
            club = [int(c["UID"]), NOMS_CLUBS.get(c["Name"], c["ShortName"]), round((note - 110) / 5.6, 1), maillot(c)]
            clubs_js.append(compact(club + [1] if c["Division"].startswith("Ligue 1 ") and pays == "FRA" else club))
            eff = effectif(par_club[c["UID"]])
            if len(par_club[c["UID"]]) >= EFFECTIF and len(eff) >= BUTEURS:
                joueurs[c["UID"]] = eff
        lignes_clubs.append(f"  {pays}: [\n    " + ",\n    ".join(clubs_js) + "\n  ]")

    entete = "// Fabriqué par outils/donnees.py à partir de fmastra : ne pas modifier à la main."
    (CHAMP / "js" / "equipes.js").write_text(
        tableau("NATIONS", [entete, "// Sélections : [nom, drapeau, fédération, niveau], par code FIFA."], lignes_nations)
        + "\n" + tableau("CLUBS", ["// Clubs par pays : [identifiant, nom, niveau, maillot (motif et couleurs), 1 s'il est en Ligue 1]."], lignes_clubs),
        encoding="utf-8", newline="\n")
    (CHAMP / "js" / "joueurs.js").write_text(
        tableau("JOUEURS", [entete, "// Par sélection (code FIFA) ou club (identifiant) : [nom, poste, niveau].",
                            "// Poste : D défenseur, M milieu, O milieu offensif ou ailier, A attaquant."],
                [f"  {cle}: {compact(eff)}" for cle, eff in joueurs.items()]),
        encoding="utf-8", newline="\n")
    print(f"{len(lignes_nations)} sélections, {nb} clubs, {len(joueurs)} effectifs")


if __name__ == "__main__":
    sys.stdout.reconfigure(encoding="utf-8")
    main(sys.argv[1])
