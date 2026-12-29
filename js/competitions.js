// Les compétitions et leurs équipes : niveau (force), drapeau ou maillot, pays pour les clubs européens.
// C'est ici qu'on ajuste les équipes et les niveaux.

let COMPETITIONS = {
  // ancienne formule : 8 groupes de 4
  c1: {
    nom: "Ligue des Champions",
    titreChampion: "Vainqueur de la Ligue des Champions",
    allerRetour: true,
    // clubs de la phase de ligue 2026-27, sans AEK Athenes, Slavia Prague, Sabah et Slovan Bratislava (32 places)
    pots: [
      [
        new Equipe("Paris SG", 10, null, generateMaillot(90, 'blue', 30, 'white', 35, 'red', 65, 'white', 70, 'blue', 100), 'FR'),
        new Equipe("Real Madrid", 9, null, generateMaillot(0, 'white', 100), 'ES'),
        new Equipe("Bayern", 9, null, generateMaillot(0, 'red', 100), 'DE'),
        new Equipe("Barcelone", 9, null, generateStripeMaillot('#004D98', '#A50044'), 'ES'),
        new Equipe("Arsenal", 9, null, generateMaillot(90, 'white', 20, '#DB0007', 80, 'white', 100), 'GB'),
        new Equipe("Liverpool", 8, null, generateMaillot(0, 'red', 100), 'GB'),
        new Equipe("Man City", 8, null, generateMaillot(0, 'lightblue', 100), 'GB'),
        new Equipe("Inter Milan", 8, null, generateStripeMaillot('blue', 'black'), 'IT')
      ], [
        new Equipe("Atletico", 7, null, generateStripeMaillot('white', 'red'), 'ES'),
        new Equipe("Bor. Dortmund", 7, null, generateStripeMaillot('yellow', 'black'), 'DE'),
        new Equipe("Naples", 7, null, generateMaillot(0, '#12A0D7', 100), 'IT'),
        new Equipe("Man United", 6, null, generateMaillot(0, '#DA291C', 100), 'GB'),
        new Equipe("Aston Villa", 6, null, generateMaillot(90, '#95BFE5', 20, '#670E36', 80, '#95BFE5', 100), 'GB'),
        new Equipe("Sporting", 6, null, generateStripeMaillotHorizontal('#008057', 'white'), 'PT'),
        new Equipe("RB Leipzig", 6, null, generateMaillot(0, 'white', 100), 'DE'),
        new Equipe("Côme", 6, null, generateMaillot(0, '#1E4FA0', 100), 'IT')
      ], [
        new Equipe("Porto", 5, null, generateStripeMaillot('white', 'blue'), 'PT'),
        new Equipe("Villarreal", 5, null, generateMaillot(0, '#FFE667', 100), 'ES'),
        new Equipe("Betis Séville", 5, null, generateStripeMaillot('#0BB363', 'white'), 'ES'),
        new Equipe("AS Rome", 5, null, generateMaillot(0, '#8E1F2F', 100), 'IT'),
        new Equipe("Stuttgart", 5, null, generateMaillot(0, 'white', 40, '#E32219', 60, 'white', 100), 'DE'),
        new Equipe("Lille", 5, null, generateMaillot(0, 'red', 100), 'FR'),
        new Equipe("Galatasaray", 5, null, generateMaillot(90, '#FDB912', 50, '#A90432', 100), 'TR'),
        new Equipe("Fenerbahçe", 4, null, generateStripeMaillot('#FFED00', '#163962'), 'TR')
      ], [
        new Equipe("PSV", 4, null, generateStripeMaillot('#ED1C24', 'white'), 'NL'),
        new Equipe("Lens", 4, null, generateMaillot(90, '#E2001A', 20, '#FFE600', 80, '#E2001A', 100), 'FR'),
        new Equipe("Club Bruges", 4, null, generateStripeMaillot('blue', 'black'), 'BE'),
        new Equipe("Shakhtar", 3, null, generateStripeMaillot('orange', 'black'), 'UA'),
        new Equipe("Feyenoord", 3, null, generateMaillot(90, '#E30613', 50, 'white', 100), 'NL'),
        new Equipe("Bodø/Glimt", 3, null, generateMaillot(0, '#FFE600', 100), 'NO'),
        new Equipe("LASK", 2, null, generateStripeMaillot('black', 'white'), 'AT'),
        new Equipe("Viking", 2, null, generateMaillot(0, '#1A2B5F', 100), 'NO')
      ]
    ]
  },
  worldCup: {
    nom: "Coupe du Monde",
    titreChampion: "Champion du monde",
    allerRetour: false,
    terrainNeutre: true,
    pots: [
      [
        new Equipe("France", 20, 'FR'),
        new Equipe("Espagne", 19, 'ES'),
        new Equipe("Allemagne", 18, 'DE'),
        new Equipe("Portugal", 17, 'PT'),
        new Equipe("Argentine", 16, 'AR'),
        new Equipe("Brésil", 17, 'BR'),
        new Equipe("Belgique", 16, 'BE'),
        new Equipe("Angleterre", 17, 'GB')
      ], [
        new Equipe("Italie", 16, 'IT'),
        new Equipe("Croatie", 15, 'HR'),
        new Equipe("Danemark", 14, 'DK'),
        new Equipe("Pays-Bas", 15, 'NL'),
        new Equipe("Maroc", 15, 'MA'),
        new Equipe("Suisse", 13, 'CH'),
        new Equipe("Suède", 14, 'SE'),
        new Equipe("Pologne", 13, 'PL')
      ], [
        new Equipe("Côte d'Ivoire", 12, 'CI'),
        new Equipe("Sénégal", 12, 'SN'),
        new Equipe("Cameroun", 11, 'CM'),
        new Equipe("Tunisie", 10, 'TN'),
        new Equipe("Mexique", 14, 'MX'),
        new Equipe("USA", 13, 'US'),
        new Equipe("Costa Rica", 9, 'CR'),
        new Equipe("Nlle-Zélande", 6, 'NZ')
      ], [
        new Equipe("Chili", 14, 'CL'),
        new Equipe("Colombie", 15, 'CO'),
        new Equipe("Uruguay", 13, 'UY'),
        new Equipe("Australie", 10, 'AU'),
        new Equipe("Japon", 13, 'JP'),
        new Equipe("Corée du Sud", 12, 'KR'),
        new Equipe("Iran", 10, 'IR'),
        new Equipe("Birmanie", 4, 'MM')
      ]
    ]
  },
  euro: {
    nom: "Euro",
    titreChampion: "Champion d'Europe",
    allerRetour: true,
    pots: [
      [
        new Equipe("Belgique", 18, 'BE'),
        new Equipe("France", 20, 'FR'),
        new Equipe("Angleterre", 19, 'GB'),
        new Equipe("Portugal", 18, 'PT'),
        new Equipe("Espagne", 19, 'ES'),
        new Equipe("Italie", 17, 'IT'),
        new Equipe("Croatie", 16, 'HR'),
        new Equipe("Allemagne", 18, 'DE')
      ], [
        new Equipe("Danemark", 15, 'DK'),
        new Equipe("Pays-Bas", 16, 'NL'),
        new Equipe("Suisse", 15, 'CH'),
        new Equipe("Pays de Galles", 14, 'WALES'),
        new Equipe("Pologne", 14, 'PL'),
        new Equipe("Suède", 15, 'SE'),
        new Equipe("Autriche", 11, 'AT'),
        new Equipe("Ukraine", 10, 'UA')
      ], [
        new Equipe("Serbie", 12, 'RS'),
        new Equipe("Turquie", 11, 'TR'),
        new Equipe("Slovaquie", 9, 'SK'),
        new Equipe("Roumanie", 9, 'RO'),
        new Equipe("Géorgie", 9, 'GE'),
        new Equipe("Hongrie", 9, 'HU'),
        new Equipe("Irlande", 10, 'IE'),
        new Equipe("Rép. Tchèque", 10, 'CZ')
      ], [
        new Equipe("Norvège", 9, 'NO'),
        new Equipe("Irlande Nd", 8, 'NORTHERN-IRELAND'),
        new Equipe("Islande", 9, 'IS'),
        new Equipe("Écosse", 8, 'SCOTLAND'),
        new Equipe("Grèce", 10, 'GR'),
        new Equipe("Finlande", 7, 'FI'),
        new Equipe("Bosnie", 8, 'BA'),
        new Equipe("Slovénie", 7, 'SI')
      ], [
        new Equipe("Monténégro", 6, 'ME'),
        new Equipe("Macédoine", 5, 'MK'),
        new Equipe("Albanie", 6, 'AL'),
        new Equipe("Bulgarie", 6, 'BG'),
        new Equipe("Israël", 6, 'IL'),
        new Equipe("Biélorussie", 5, 'BY'),
        new Equipe("Lettonie", 3, 'LV'),
        new Equipe("Luxembourg", 3, 'LU')
      ], [
        new Equipe("Arménie", 3, 'AM'),
        new Equipe("Chypre", 2, 'CY'),
        new Equipe("Îles Féroé", 1, 'FO'),
        new Equipe("Azerbaïdjan", 2, 'AZ'),
        new Equipe("Estonie", 1, 'EE'),
        new Equipe("Kosovo", 1, 'KOSOVO'),
        new Equipe("Kazakhstan", 1, 'KZ'),
        new Equipe("Lituanie", 1, 'LT')
      ]/*, [
        new Equipe("Andorre", 0, 'AD'),
        new Equipe("Malte", 0, 'MT'),
        new Equipe("Moldavie", 0, 'MD'),
        new Equipe("Liechtenstein", 0, 'LI'),
        new Equipe("Gibraltar", 0, 'GI'),
        new Equipe("St-Marin", 0, 'SM')
      ]*/
    ]
  },
  ligue1: {
    nom: "Ligue 1",
    titreChampion: "Champion de France",
    allerRetour: true,
    // saison 2026-27
    equipes: [
        new Equipe("Angers", 3),
        new Equipe("Auxerre", 3),
        new Equipe("Brest", 4),
        new Equipe("Le Havre", 3),
        new Equipe("Le Mans", 2),
        new Equipe("Lens", 7),
        new Equipe("Lille", 7),
        new Equipe("Lorient", 3),
        new Equipe("Lyon", 7),
        new Equipe("Marseille", 8),
        new Equipe("Monaco", 7),
        new Equipe("Nice", 5),
        new Equipe("Paris FC", 4),
        new Equipe("Paris SG", 10),
        new Equipe("Rennes", 6),
        new Equipe("Strasbourg", 6),
        new Equipe("Toulouse", 5),
        new Equipe("Troyes", 2)
    ]
  }
};

// Nouvelle formule de la Ligue des Champions : poule unique de 36 clubs en 8 journées, barrages, tableau final.
// Les 32 clubs de l'ancienne formule et les 4 qui n'y tenaient pas, répartis par niveau en 4 chapeaux de 9.
COMPETITIONS.c1Ligue = {
  nom: "Ligue des Champions",
  titreChampion: "Vainqueur de la Ligue des Champions",
  allerRetour: true,
  finaleUnique: true,       // finale en un seul match, sur terrain neutre
  sansButsExterieur: true,  // à égalité sur les deux matchs : tirs au but
  phaseDeLigue: true,
  pots: repartirEnPots(COMPETITIONS.c1.pots.flat().concat([
    new Equipe("AEK Athènes", 3, null, generateMaillot(0, '#F8D808', 100), 'GR'),
    new Equipe("Slavia Prague", 3, null, generateMaillot(90, '#E00000', 50, 'white', 100), 'CZ'),
    new Equipe("Slovan Bratislava", 2, null, generateMaillot(0, '#70B8F0', 100), 'SK'),
    new Equipe("Sabah", 1, null, generateStripeMaillot('black', '#F870B8'), 'AZ')
  ]), 4)
};

function repartirEnPots(equipes, nbPots) {
  var triees = equipes.slice().sort((e1, e2) => e2.niveau - e1.niveau);
  var taille = triees.length / nbPots;
  return Array.from({length: nbPots}, (_, i) => triees.slice(i*taille, (i+1)*taille));
}

function generateStripeMaillot(color1, color2) {
  return generateMaillot(90, color1, 19, color2, 41, color1, 59, color2, 81, color1, 100);
}

function generateStripeMaillotHorizontal(color1, color2) {
  return generateMaillot(0, color1, 19, color2, 41, color1, 59, color2, 81, color1, 100);
}

function generateMaillot(angle) {

  var background = `linear-gradient(${angle}deg, `;

  var args = Array.from(arguments).splice(1);

  var currentStop = 0;
  var colors = [];
  for (var i=0; i<args.length; i=i+2) {
    var color = args[i];
    var stop = args[i+1];
    colors.push(`${color} ${currentStop}%`);
    colors.push(`${color} ${stop}%`);
    currentStop = stop;
  }

  background += colors.join(', ') + ')';
  return background;
}

