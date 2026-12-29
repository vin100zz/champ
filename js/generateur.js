'use strict';

// Générateur de compétitions : les réglages de l'écran d'accueil, leurs limites et le choix des équipes.
// Les équipes viennent de js/equipes.js ; le tirage des groupes et des tableaux est dans js/tournoi.js.

// Fédérations, et leur poids quand on en mélange plusieurs. Sur 32 sélections :
// 14 européennes, 5 sud-américaines, 5 africaines, 4 asiatiques, 3 nord-américaines, 1 océanienne.
var FEDERATIONS = {
  Europe: {nom: 'Europe', poids: {selections: 14, clubs: 14}},
  AmSud: {nom: 'Am. Sud', poids: {selections: 4.5, clubs: 6}},
  AmNord: {nom: 'Am. Nord', poids: {selections: 3.5, clubs: 4}},
  Afrique: {nom: 'Afrique', poids: {selections: 5, clubs: 4}},
  Asie: {nom: 'Asie', poids: {selections: 4.5, clubs: 4}},
  Oceanie: {nom: 'Océanie', poids: {selections: 0.5, clubs: 0.5}}
};

var TAILLES_COUPE = [4, 8, 16, 32, 64, 128];
var NB_GROUPES = [2, 4, 8];
var TAILLES_GROUPE = [4, 5, 6, 7, 8];
var MIN_EQUIPES = 4;
var MAX_CHAMPIONNAT = 20;
var EQUIPES_LIGUE = 36;
var TEMPERATURE_MAX = 10;

// Réglages : type (clubs ou selections), federations ou pays (clubs d'un seul pays), format (coupe, championnat,
// groupes ou ligue), taille (coupe), nbEquipes (championnat), nbGroupes et parGroupe, allerRetour (élimination
// directe), temperature, modele (null dès qu'on change un réglage).
var REGLAGES_PAR_DEFAUT = {
  type: 'selections', federations: Object.keys(FEDERATIONS), pays: null, format: 'groupes',
  taille: 32, nbEquipes: 18, nbGroupes: 8, parGroupe: 4, allerRetour: false, temperature: 3, modele: 'worldcup'
};

var MODELES = {
  worldcup: {nom: 'Coupe du Monde', titreChampion: 'Champion du monde', reglages: {}},
  euro: {nom: 'Euro', titreChampion: "Champion d'Europe", reglages: {federations: ['Europe']}},
  c1: {nom: 'Ligue des Champions', titreChampion: 'Vainqueur de la Ligue des Champions',
    reglages: {type: 'clubs', federations: ['Europe'], format: 'ligue', allerRetour: true}},
  // les vrais clubs de la saison, sans tirage
  ligue1: {nom: 'Ligue 1', titreChampion: 'Champion de France',
    reglages: {type: 'clubs', federations: [], pays: 'FRA', format: 'championnat', temperature: 0}}
};

function reglagesDuModele(modele) {
  return Object.assign({}, REGLAGES_PAR_DEFAUT, MODELES[modele].reglages, {modele: modele});
}

var NOMS_FORMATS = {coupe: 'Coupe', championnat: 'Championnat', groupes: 'Groupes', ligue: 'Ligue'};

function creerCompetition(reglages) {
  var modele = MODELES[reglages.modele];
  var selections = reglages.type == 'selections';
  return {
    nom: modele ? modele.nom : NOMS_FORMATS[reglages.format],
    titreChampion: modele ? modele.titreChampion : 'Vainqueur',
    format: reglages.format,
    nbGroupes: reglages.nbGroupes,
    allerRetour: reglages.allerRetour,           // élimination directe, sauf la finale
    groupesAllerRetour: !selections,             // groupes et championnat
    terrainNeutre: selections && reglages.format != 'ligue', // groupes et championnat
    coupeTerrainNeutre: selections               // matchs simples à élimination directe
  };
}

// Equipes : toujours le même objet pour un même identifiant (on les compare avec ==)

var CATALOGUE = {selections: {}, clubs: {}, parId: {}};

Object.entries(NATIONS).forEach(([code, [nom, drapeau, federation, niveau]]) => {
  var equipe = new Equipe(code, nom, niveau, drapeau, null, code, federation);
  (CATALOGUE.selections[federation] = CATALOGUE.selections[federation] || []).push(equipe);
  CATALOGUE.parId[code] = equipe;
});
Object.entries(CLUBS).forEach(([pays, clubs]) => {
  CATALOGUE.clubs[pays] = clubs.map(([id, nom, niveau, maillot, ligue1]) => {
    var equipe = new Equipe(id, nom, niveau, null, dessinerMaillot(maillot), pays, NATIONS[pays][2]);
    equipe.ligue1 = !!ligue1;
    CATALOGUE.parId[id] = equipe;
    return equipe;
  });
});

function clubsDe(federation) {
  return Object.keys(CATALOGUE.clubs).filter(pays => NATIONS[pays][2] == federation).flatMap(pays => CATALOGUE.clubs[pays]);
}

// Equipes parmi lesquelles tirer, par fédération (ou par pays : une seule liste)
function viviers(reglages) {
  if (reglages.pays) {
    var clubs = CATALOGUE.clubs[reglages.pays];
    return {[reglages.pays]: reglages.modele == 'ligue1' ? clubs.filter(c => c.ligue1) : clubs};
  }
  return Object.fromEntries(reglages.federations.map(f =>
    [f, reglages.type == 'selections' ? CATALOGUE.selections[f] : clubsDe(f)]));
}

function nbDisponibles(reglages) {
  return Object.values(viviers(reglages)).reduce((total, equipes) => total + equipes.length, 0);
}

// Pays proposés pour les compétitions de clubs : au moins de quoi faire deux groupes
function paysProposes() {
  return Object.keys(CATALOGUE.clubs).filter(pays => CATALOGUE.clubs[pays].length >= 2 * MIN_EQUIPES)
    .sort((p1, p2) => NATIONS[p1][0].localeCompare(NATIONS[p2][0], 'fr'));
}

// Limites

function formatPossible(format, disponibles) {
  return format != 'ligue' || disponibles >= EQUIPES_LIGUE;
}

// Réglages ramenés à ce que permettent les équipes disponibles, avec le nombre d'équipes (total)
function ajuster(reglages) {
  var disponibles = nbDisponibles(reglages);
  var plusGrand = (valeurs, voulu, possible) => valeurs.filter(v => v <= voulu && possible(v)).pop() || valeurs[0];
  var r = Object.assign({}, reglages, {
    format: formatPossible(reglages.format, disponibles) ? reglages.format : 'groupes',
    taille: plusGrand(TAILLES_COUPE, reglages.taille, v => v <= disponibles),
    nbEquipes: Math.min(reglages.nbEquipes, disponibles, MAX_CHAMPIONNAT),
    nbGroupes: plusGrand(NB_GROUPES, reglages.nbGroupes, v => v * MIN_EQUIPES <= disponibles),
    disponibles: disponibles
  });
  // pas assez d'équipes pour remplir les groupes : certains seront plus petits
  r.total = {coupe: r.taille, championnat: r.nbEquipes, ligue: EQUIPES_LIGUE,
    groupes: Math.min(r.nbGroupes * r.parGroupe, disponibles)}[r.format];
  return r;
}

// Choix des équipes

var HASARD_MAX = 1.8;       // en niveaux, à la température maximale
var PENALITE_PAYS = 0.7;    // en niveaux, par club déjà retenu du même pays
var PART_MAX_PAYS = 1 / 6;  // au plus 6 clubs d'un pays sur 36
var CANDIDATS = 3;          // on tire parmi les 3 x N meilleures : au-delà, trop de petites équipes sortiraient

// Niveau brouillé par le hasard (loi de Gumbel). Prendre les N plus grands revient à tirer les équipes une à une
// avec une probabilité proportionnelle à exp(niveau / hasard) : les gros gardent toujours de très bonnes chances.
// A la température 0, ce sont exactement les N meilleures.
function brouiller(equipes, temperature) {
  var hasard = HASARD_MAX * Math.pow(temperature / TEMPERATURE_MAX, 1.5);
  return equipes
    .map(equipe => ({equipe: equipe, note: equipe.niveau - hasard * Math.log(-Math.log(Math.random() || 0.5))}))
    .sort((a, b) => b.note - a.note);
}

// Places de chaque fédération : au moins une, puis au prorata des poids (méthode de Sainte-Laguë)
function repartirPlaces(total, federations, disponibles, poids) {
  var places = Object.fromEntries(federations.map(f => [f, 0]));
  var reste = total;
  if (total >= federations.length) {
    federations.forEach(f => places[f] = 1);
    reste -= federations.length;
  }
  for (; reste > 0; --reste) {
    var suivante = federations.filter(f => places[f] < disponibles[f])
      .sort((a, b) => poids[b] / (places[b] + 0.5) - poids[a] / (places[a] + 0.5))[0];
    places[suivante]++;
  }
  return places;
}

function choisir(equipes, nb, temperature) {
  var candidats = brouiller(equipes, 0).slice(0, CANDIDATS * nb).map(e => e.equipe);
  return brouiller(candidats, temperature).slice(0, nb).map(e => e.equipe);
}

// Clubs d'une fédération : les mieux notés, mais chaque club retenu coûte des places aux suivants de son pays
function choisirClubs(clubs, nb, temperature) {
  var files = {};
  brouiller(clubs, temperature).forEach(c => (files[c.equipe.pays] = files[c.equipe.pays] || []).push(c));
  files = Object.values(files);

  var maximum = Math.ceil(nb * PART_MAX_PAYS);
  while (files.reduce((total, file) => total + Math.min(file.length, maximum), 0) < nb) {
    maximum++;
  }

  var pris = files.map(() => 0);
  var choisis = [];
  while (choisis.length < nb) {
    var meilleur = -1;
    var meilleureNote = -Infinity;
    files.forEach((file, i) => {
      if (pris[i] < Math.min(file.length, maximum) && file[pris[i]].note - PENALITE_PAYS * pris[i] > meilleureNote) {
        meilleur = i;
        meilleureNote = file[pris[i]].note - PENALITE_PAYS * pris[i];
      }
    });
    choisis.push(files[meilleur][pris[meilleur]++].equipe);
  }
  return choisis;
}

// Equipes d'une compétition, de la plus forte à la plus faible (réglages déjà ajustés)
function tirerEquipes(reglages) {
  var listes = viviers(reglages);
  var cles = Object.keys(listes);
  var equipes;
  if (reglages.pays) {
    equipes = choisir(listes[reglages.pays], reglages.total, reglages.temperature);
  } else {
    var places = repartirPlaces(reglages.total, cles,
      Object.fromEntries(cles.map(f => [f, listes[f].length])),
      Object.fromEntries(cles.map(f => [f, FEDERATIONS[f].poids[reglages.type]])));
    equipes = cles.flatMap(f => reglages.type == 'clubs'
      ? choisirClubs(choisirClubs(listes[f], Math.min(CANDIDATS * places[f], listes[f].length), 0), places[f], reglages.temperature)
      : choisir(listes[f], places[f], reglages.temperature));
  }
  return equipes.sort((e1, e2) => e2.niveau - e1.niveau);
}

// Maillots : "s 004D98 A50044", motif puis couleurs (voir outils/donnees.py)

function dessinerMaillot(texte) {
  var [motif, ...couleurs] = texte.split(' ');
  var [a, b, c] = couleurs.map(couleur => '#' + couleur);
  b = b || a;
  return {
    s: () => degrade(90, a, 19, b, 41, a, 59, b, 81, a, 100),
    h: () => degrade(0, a, 19, b, 41, a, 59, b, 81, a, 100),
    m: () => degrade(90, a, 50, b, 100),
    b: () => degrade(0, a, 38, b, 62, a, 100),
    c: () => degrade(90, a, 35, b, 65, a, 100),
    d: () => degrade(45, a, 38, b, 62, a, 100),
    e: () => degrade(90, b, 20, a, 80, b, 100),
    p: () => degrade(90, a, 30, c, 35, b, 65, c, 70, a, 100)
  }[motif]?.() || a;
}

// degrade(angle, couleur, fin en %, couleur, fin en %...) : bandes aux bords nets
function degrade(angle, ...bandes) {
  var arrets = [];
  for (let i=0; i<bandes.length; i=i+2) {
    arrets.push(`${bandes[i]} ${i ? bandes[i-1] : 0}% ${bandes[i+1]}%`);
  }
  return `linear-gradient(${angle}deg, ${arrets.join(', ')})`;
}
