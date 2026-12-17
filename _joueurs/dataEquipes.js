function Match(dom, ext, matchRetour)
{
  this.dom = dom;
  this.ext = ext;
  this.butsDom = null;
  this.butsExt = null;
  this.equipeTab = null;
  this.matchRetour = matchRetour;
}

function Equipe(nom, niveau, flag, maillot)
{
  this.nom = nom;
  this.niveau = niveau;
  this.flag = flag;
  this.maillot = maillot;
}

function StatsEquipe(equipe)
{
  this.equipe = equipe;
  this.v = 0;
  this.n = 0;
  this.d = 0;
  this.bp = 0;
  this.bc = 0;
}

class Groupe {
  constructor(equipes, allerRetour) {
    this.statsEquipes = {};
    equipes.forEach(e => this.statsEquipes[e.nom] = new StatsEquipe(e));

    this.computeClassement();

    this.journees = computeJournees(equipes.slice(), allerRetour);
  }

  computeClassement() {
    this.classement = Object.values(this.statsEquipes).sort((stat1, stat2) => {
      var nbPoints1 = 1000000*(stat1.v*3 + stat1.n)+1000*(stat1.bp-stat1.bc)+stat1.bp;
      var nbPoints2 = 1000000*(stat2.v*3 + stat2.n)+1000*(stat2.bp-stat2.bc)+stat2.bp;
      return nbPoints2 - nbPoints1;
    });
  }

  termine() {
    return this.journees.every(j => j.every(m => m.butsDom != null));
  }
}

// Phase finale

function estJoue(match) {
  return match.butsDom != null && (!match.matchRetour || match.matchRetour.butsDom != null);
}

function tourTermine(round) {
  return round.every(estJoue);
}

// equipe qualifiee d'une confrontation (aller-retour : cumul, puis buts a l'exterieur, puis tirs au but)
function qualifie(match) {
  if (!estJoue(match)) {
    return null;
  }
  var r = match.matchRetour;
  if (r) {
    var buts1 = 1000*(match.butsDom + r.butsExt) + r.butsExt;
    var buts2 = 1000*(match.butsExt + r.butsDom) + match.butsExt;
    return buts1 == buts2 ? r.equipeTab : (buts1 > buts2 ? match.dom : match.ext);
  }
  return match.butsDom == match.butsExt ? match.equipeTab : (match.butsDom > match.butsExt ? match.dom : match.ext);
}

// la confrontation s'est-elle jouee aux tirs au but ?
function auxTab(match) {
  if (!estJoue(match)) {
    return false;
  }
  var r = match.matchRetour;
  if (!r) {
    return match.butsDom == match.butsExt;
  }
  return match.butsDom + r.butsExt == match.butsExt + r.butsDom && r.butsExt == match.butsExt;
}

function Coupe(equipes, competition) {
  this.computeMatches = function (equipes) {
    var matches = [];
    for (let i=0; i<equipes.length; i=i+2) {
      var matchRetour = competition.allerRetour ? new Match(equipes[i+1], equipes[i]) : null;
      matches.push(new Match(equipes[i], equipes[i+1], matchRetour));
    }
    return matches;
  }

  this.dernierTour = function () {
    return this.rounds[this.rounds.length-1];
  }

  this.computeNextRound = function () {
    this.rounds.push(this.computeMatches(this.dernierTour().map(qualifie)));
  }

  this.champion = function () {
    var tour = this.dernierTour();
    return tour.length == 1 ? qualifie(tour[0]) : null;
  }

  this.rounds = [];
  this.rounds.push(this.computeMatches(equipes));
}

function tirageAuSort(competition) {
  if (competition.equipes) {
    return [new Groupe(competition.equipes, competition.allerRetour)];
  }

  // copie des pots : on peut refaire un tirage sans vider les donnees
  var pots = competition.pots.map(pot => pot.slice());
  var nbPots = pots.length;
  var nbGroupes = pots[0].length;

  var groupes = [];

  for (let j=0; j<nbPots; ++j) {
    shuffle(pots[j]);
  }

  for (let i=0; i<nbGroupes; ++i) {
    var equipesGroupe = [];
    for (let j=0; j<nbPots; ++j) {
      equipesGroupe.push(pots[j].pop());
    }
    groupes.push(new Groupe(equipesGroupe, competition.allerRetour));
  }
  return groupes;
}

let COMPETITIONS = {
  c1: {
    nom: "Ligue des Champions",
    titreChampion: "Vainqueur de la Ligue des Champions",
    allerRetour: true,
    // clubs de la phase de ligue 2026-27, sans AEK Athenes, Slavia Prague, Sabah et Slovan Bratislava (32 places)
    pots: [
      [
        new Equipe("Paris SG", 10, null, generateMaillot(90, 'blue', 30, 'white', 35, 'red', 65, 'white', 70, 'blue', 100)),
        new Equipe("Real Madrid", 9, null, generateMaillot(0, 'white', 100)),
        new Equipe("Bayern", 9, null, generateMaillot(0, 'red', 100)),
        new Equipe("Barcelone", 9, null, generateStripeMaillot('#004D98', '#A50044')),
        new Equipe("Arsenal", 9, null, generateMaillot(90, 'white', 20, '#DB0007', 80, 'white', 100)),
        new Equipe("Liverpool", 8, null, generateMaillot(0, 'red', 100)),
        new Equipe("Man City", 8, null, generateMaillot(0, 'lightblue', 100)),
        new Equipe("Inter Milan", 8, null, generateStripeMaillot('blue', 'black'))
      ], [
        new Equipe("Atletico", 7, null, generateStripeMaillot('white', 'red')),
        new Equipe("Bor. Dortmund", 7, null, generateStripeMaillot('yellow', 'black')),
        new Equipe("Naples", 7, null, generateMaillot(0, '#12A0D7', 100)),
        new Equipe("Man United", 6, null, generateMaillot(0, '#DA291C', 100)),
        new Equipe("Aston Villa", 6, null, generateMaillot(90, '#95BFE5', 20, '#670E36', 80, '#95BFE5', 100)),
        new Equipe("Sporting", 6, null, generateStripeMaillotHorizontal('#008057', 'white')),
        new Equipe("RB Leipzig", 6, null, generateMaillot(0, 'white', 100)),
        new Equipe("Côme", 6, null, generateMaillot(0, '#1E4FA0', 100))
      ], [
        new Equipe("Porto", 5, null, generateStripeMaillot('white', 'blue')),
        new Equipe("Villarreal", 5, null, generateMaillot(0, '#FFE667', 100)),
        new Equipe("Betis Séville", 5, null, generateStripeMaillot('#0BB363', 'white')),
        new Equipe("AS Rome", 5, null, generateMaillot(0, '#8E1F2F', 100)),
        new Equipe("Stuttgart", 5, null, generateMaillot(0, 'white', 40, '#E32219', 60, 'white', 100)),
        new Equipe("Lille", 5, null, generateMaillot(0, 'red', 100)),
        new Equipe("Galatasaray", 5, null, generateMaillot(90, '#FDB912', 50, '#A90432', 100)),
        new Equipe("Fenerbahçe", 4, null, generateStripeMaillot('#FFED00', '#163962'))
      ], [
        new Equipe("PSV", 4, null, generateStripeMaillot('#ED1C24', 'white')),
        new Equipe("Lens", 4, null, generateMaillot(90, '#E2001A', 20, '#FFE600', 80, '#E2001A', 100)),
        new Equipe("Club Bruges", 4, null, generateStripeMaillot('blue', 'black')),
        new Equipe("Shakhtar", 3, null, generateStripeMaillot('orange', 'black')),
        new Equipe("Feyenoord", 3, null, generateMaillot(90, '#E30613', 50, 'white', 100)),
        new Equipe("Bodø/Glimt", 3, null, generateMaillot(0, '#FFE600', 100)),
        new Equipe("LASK", 2, null, generateStripeMaillot('black', 'white')),
        new Equipe("Viking", 2, null, generateMaillot(0, '#1A2B5F', 100))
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


function shuffle(array) {
  array.sort(() => Math.random() - 0.5);
}

function computeJournees(equipes, allerRetour) {

  shuffle(equipes);

  let journees = [];

  for (let i=0; i<equipes.length-1; ++i) {
    let matches = [];
    let j=0;
    while (j<equipes.length/2) {
      let equipe1 = equipes[j];
      let equipe2 = equipes[equipes.length-j-1];
      matches.push(new Match(i%2 ? equipe1 : equipe2, i%2 ? equipe2 : equipe1));
      ++j;
    }
    shuffle(matches);
    journees.push(matches);

    const last = equipes.pop();
    equipes.splice(1, 0, last);
  }

  if (allerRetour) {
    const nbJournees = journees.length;
    for (let i=0; i<nbJournees; ++i) {
      journees.push(journees[i].map(match => new Match(match.ext, match.dom)));
    }
  }

  return journees;
}
