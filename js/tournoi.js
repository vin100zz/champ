// Logique des compétitions : matchs, groupes, classement, phase finale, tirage au sort.

function Match(dom, ext, matchRetour)
{
  this.dom = dom;
  this.ext = ext;
  this.butsDom = null;
  this.butsExt = null;
  this.equipeTab = null;
  this.buteursDom = ''; // "Olise, Mbappé (2)" : voir js/buteurs.js
  this.buteursExt = '';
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

// matchs des groupes puis de la phase finale (coupe : null si elle n'a pas commence)
function tousLesMatchs(groupes, coupe) {
  var matchs = [];
  groupes.forEach(g => g.journees.forEach(j => matchs.push(...j)));
  if (coupe) {
    coupe.rounds.forEach(round => round.forEach(m => {
      matchs.push(m);
      if (m.matchRetour) {
        matchs.push(m.matchRetour);
      }
    }));
  }
  return matchs;
}
