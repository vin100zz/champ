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
  this.terrainNeutre = false;
  this.sansButsExterieur = false; // confrontation aller-retour ou les buts a l'exterieur ne departagent pas
}

function Equipe(nom, niveau, flag, maillot, pays)
{
  this.nom = nom;
  this.niveau = niveau;
  this.flag = flag;
  this.maillot = maillot;
  this.pays = pays;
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
  // journees : calendrier deja tire au sort ; sinon toutes les equipes se rencontrent
  constructor(equipes, allerRetour, journees) {
    this.statsEquipes = {};
    equipes.forEach(e => this.statsEquipes[e.nom] = new StatsEquipe(e));

    this.computeClassement();

    this.journees = journees || computeJournees(equipes.slice(), allerRetour);
  }

  computeClassement() {
    this.classement = Object.values(this.statsEquipes).sort((stat1, stat2) => {
      var nbPoints1 = 1000000*(stat1.v*3 + stat1.n)+1000*(stat1.bp-stat1.bc)+stat1.bp;
      var nbPoints2 = 1000000*(stat2.v*3 + stat2.n)+1000*(stat2.bp-stat2.bc)+stat2.bp;
      return nbPoints2 - nbPoints1;
    });
  }

  nbJourneesTerminees() {
    return this.journees.filter(j => j.every(m => m.butsDom != null)).length;
  }

  // premiere journee pas encore terminee (-1 si toutes le sont)
  prochaineJournee() {
    return this.journees.findIndex(j => j.some(m => m.butsDom == null));
  }

  termine() {
    return this.journees.every(j => j.every(m => m.butsDom != null));
  }
}

// un championnat (competition.equipes) n'a pas de phase finale
function aPhaseFinale(competition) {
  return !competition.equipes;
}

// Phase finale

function estJoue(match) {
  return match.butsDom != null && (!match.matchRetour || match.matchRetour.butsDom != null);
}

function tourTermine(round) {
  return round.every(estJoue);
}

// equipe qualifiee d'une confrontation (aller-retour : cumul, puis buts a l'exterieur
// sauf sansButsExterieur, puis tirs au but)
function qualifie(match) {
  if (!estJoue(match)) {
    return null;
  }
  var r = match.matchRetour;
  if (r) {
    var poidsExterieur = match.sansButsExterieur ? 0 : 1;
    var buts1 = 1000*(match.butsDom + r.butsExt) + poidsExterieur*r.butsExt;
    var buts2 = 1000*(match.butsExt + r.butsDom) + poidsExterieur*match.butsExt;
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
  return match.butsDom + r.butsExt == match.butsExt + r.butsDom && (match.sansButsExterieur || r.butsExt == match.butsExt);
}

// exempts : equipes qui entrent au deuxieme tour ; le premier est alors un tour de barrages,
// dont le vainqueur du match i affronte exempts[i].
// En aller-retour, la deuxieme equipe de chaque paire recoit au match retour.
function Coupe(equipes, competition, exempts) {
  this.computeMatches = function (equipes) {
    var matches = [];
    for (let i=0; i<equipes.length; i=i+2) {
      var finaleUnique = competition.finaleUnique && equipes.length == 2;
      var matchRetour = competition.allerRetour && !finaleUnique ? new Match(equipes[i+1], equipes[i]) : null;
      var match = new Match(equipes[i], equipes[i+1], matchRetour);
      match.terrainNeutre = !!finaleUnique;
      match.sansButsExterieur = !!competition.sansButsExterieur;
      matches.push(match);
    }
    return matches;
  }

  this.dernierTour = function () {
    return this.rounds[this.rounds.length-1];
  }

  this.computeNextRound = function () {
    var qualifies = this.dernierTour().map(qualifie);
    if (this.exempts && this.rounds.length == 1) {
      qualifies = qualifies.flatMap((equipe, i) => [equipe, this.exempts[i]]);
    }
    this.rounds.push(this.computeMatches(qualifies));
  }

  this.champion = function () {
    var tour = this.dernierTour();
    return tour.length == 1 ? qualifie(tour[0]) : null;
  }

  this.exempts = exempts || null; // propriete, pour etre enregistree par js/sauvegarde.js
  this.rounds = [];
  this.rounds.push(this.computeMatches(equipes));
}

// Tableau final apres la phase de ligue : les 8 premiers en huitiemes, du 9e au 24e en barrages.
// Comme a l'UEFA, les equipes vont par paires (1-2, 3-4... 23-24) tirees au sort entre les deux moities du
// tableau : 1 et 2 ne peuvent se retrouver qu'en finale. La mieux classee recoit au match retour.
function tableauApresLigue(classement, competition) {
  var barragistes = [];
  var exempts = [];

  // [tete de serie, barragiste, adversaire du barragiste] : rang de la premiere equipe de chaque paire
  var paires = [[5, 11, 21], [3, 13, 19], [7, 9, 23], [1, 15, 17]].map(rangs => rangs.map(rang => {
    var paire = [classement[rang-1].equipe, classement[rang].equipe];
    shuffle(paire);
    return paire;
  }));

  for (let moitie=0; moitie<2; ++moitie) {
    paires.forEach(([tetes, barragistesHaut, barragistesBas]) => {
      barragistes.push(barragistesBas[moitie], barragistesHaut[moitie]);
      exempts.push(tetes[moitie]);
    });
  }
  return new Coupe(barragistes, competition, exempts);
}

// Tableau final apres les groupes : 1er A - 2e B, 1er C - 2e D... dans une moitie, 1er B - 2e A... dans l'autre.
// En aller-retour, le premier du groupe recoit au match retour.
function tableauApresGroupes(groupes, competition) {
  var affiche = (premier, deuxieme) => {
    var equipes = [groupes[premier].classement[0].equipe, groupes[deuxieme].classement[1].equipe];
    return competition.allerRetour ? equipes.reverse() : equipes;
  };

  var haut = [];
  var bas = [];
  for (let i=0; i<groupes.length; i=i+2) {
    haut.push(affiche(i, i+1));
    bas.unshift(affiche(i+1, i));
  }
  return new Coupe(haut.concat(bas).flat(), competition);
}

function tirageAuSort(competition) {
  if (competition.equipes) {
    return [new Groupe(competition.equipes, competition.allerRetour)];
  }

  // copie des pots : on peut refaire un tirage sans vider les donnees
  var pots = competition.pots.map(pot => pot.slice());

  if (competition.phaseDeLigue) {
    return [new Groupe(pots.flat(), false, tirerPhaseDeLigue(pots))];
  }

  return reessayer(() => tirerGroupes(pots)).map(equipes => new Groupe(equipes, competition.allerRetour));
}

// Une equipe de chaque pot par groupe. Rend null si deux clubs du meme pays sont ensemble : on refait
// alors tout le tirage (une soixantaine d'essais en moyenne), ce qui garde les tirages permis equiprobables.
function tirerGroupes(pots) {
  pots.forEach(shuffle);
  const groupes = pots[0].map((_, i) => pots.map(pot => pot[i]));
  return groupes.some(memePays) ? null : groupes;
}

// les selections nationales n'ont pas de pays renseigne : elles ne sont pas concernees
function memePays(equipes) {
  const pays = equipes.map(e => e.pays).filter(p => p);
  return new Set(pays).size < pays.length;
}

function shuffle(array) {
  // Fisher-Yates : tous les ordres sont equiprobables (ce n'est pas le cas d'un tri au hasard)
  for (let i=array.length-1; i>0; --i) {
    const j = Math.floor(Math.random() * (i+1));
    [array[i], array[j]] = [array[j], array[i]];
  }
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

// Phase de ligue : chaque equipe joue 8 matchs, contre 2 equipes de chaque pot, une a domicile et une
// a l'exterieur. Jamais contre un club de son pays, et au plus 2 clubs d'un meme pays etranger.

const MAX_MEME_PAYS = 2;

// Les tirages ci-dessous avancent au hasard et peuvent se bloquer (ils rendent alors null) :
// on recommence, un tirage complet prend quelques millisecondes.
function reessayer(tirage) {
  let resultat = null;
  while (!resultat) {
    resultat = tirage();
  }
  return resultat;
}

function tirerPhaseDeLigue(pots) {
  return reessayer(() => {
    const matchs = reessayer(() => tirerAffiches(pots));
    // certaines listes de matchs ne tiennent pas en 8 journees : on en tire une autre apres quelques essais
    for (let essai=0; essai<20; ++essai) {
      const journees = repartirEnJournees(matchs, 2*pots.length);
      if (journees) {
        shuffle(journees);
        return journees;
      }
    }
    return null;
  });
}

// liste des matchs : pour chaque couple de pots, chaque equipe du premier recoit une equipe du second
function tirerAffiches(pots) {
  const matchs = [];
  const adversaires = new Map(pots.flat().map(e => [e, []]));

  const possible = (dom, ext) => dom != ext && dom.pays != ext.pays
    && !adversaires.get(dom).includes(ext)
    && adversaires.get(dom).filter(e => e.pays == ext.pays).length < MAX_MEME_PAYS
    && adversaires.get(ext).filter(e => e.pays == dom.pays).length < MAX_MEME_PAYS;

  for (const potDom of pots) {
    for (const potExt of pots) {
      const aRecevoir = potDom.slice();
      const visiteurs = potExt.slice();
      while (aRecevoir.length) {
        const [dom, choix] = plusContraint(aRecevoir, e => visiteurs.filter(v => possible(e, v)));
        if (!choix.length) {
          return null;
        }
        const ext = choix[Math.floor(Math.random() * choix.length)];
        aRecevoir.splice(aRecevoir.indexOf(dom), 1);
        visiteurs.splice(visiteurs.indexOf(ext), 1);
        adversaires.get(dom).push(ext);
        adversaires.get(ext).push(dom);
        matchs.push(new Match(dom, ext));
      }
    }
  }
  return matchs;
}

// journees ou chaque equipe joue exactement une fois
function repartirEnJournees(matchs, nbJournees) {
  let restants = matchs.slice();
  const journees = [];
  for (let i=0; i<nbJournees; ++i) {
    let journee = null;
    for (let essai=0; essai<20 && !journee; ++essai) {
      journee = tirerJournee(restants);
    }
    if (!journee) {
      return null;
    }
    journees.push(journee);
    restants = restants.filter(m => !journee.includes(m));
  }
  return journees;
}

function tirerJournee(matchs) {
  const journee = [];
  let aPlacer = [...new Set(matchs.flatMap(m => [m.dom, m.ext]))];
  while (aPlacer.length) {
    const [, choix] = plusContraint(aPlacer, e => matchs.filter(m =>
      (m.dom == e && aPlacer.includes(m.ext)) || (m.ext == e && aPlacer.includes(m.dom))));
    if (!choix.length) {
      return null;
    }
    const match = choix[Math.floor(Math.random() * choix.length)];
    journee.push(match);
    aPlacer = aPlacer.filter(e => e != match.dom && e != match.ext);
  }
  shuffle(journee);
  return journee;
}

// [element, ses choix] pour l'element qui a le moins de choix (au hasard a egalite) : le placer d'abord evite les impasses
function plusContraint(elements, choixDe) {
  const candidats = elements.map(e => [e, choixDe(e)]);
  const minimum = Math.min(...candidats.map(c => c[1].length));
  const meilleurs = candidats.filter(c => c[1].length == minimum);
  return meilleurs[Math.floor(Math.random() * meilleurs.length)];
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
