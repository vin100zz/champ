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
}

// id : code FIFA d'une selection, identifiant d'un club ; pays : code FIFA
function Equipe(id, nom, niveau, flag, maillot, pays, federation)
{
  this.id = id;
  this.nom = nom;
  this.niveau = niveau;
  this.flag = flag;
  this.maillot = maillot;
  this.pays = pays;
  this.federation = federation;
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
    equipes.forEach(e => this.statsEquipes[e.id] = new StatsEquipe(e));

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

// un championnat n'a pas de phase finale
function aPhaseFinale(competition) {
  return competition.format != 'championnat';
}

// Phase finale

function estJoue(match) {
  return match.butsDom != null && (!match.matchRetour || match.matchRetour.butsDom != null);
}

function tourTermine(round) {
  return round.every(estJoue);
}

// equipe qualifiee d'une confrontation (aller-retour : cumul des deux matchs), aux tirs au but en cas d'egalite
function qualifie(match) {
  if (!estJoue(match)) {
    return null;
  }
  var r = match.matchRetour;
  var butsDom = match.butsDom + (r ? r.butsExt : 0);
  var butsExt = match.butsExt + (r ? r.butsDom : 0);
  return butsDom == butsExt ? (r || match).equipeTab : (butsDom > butsExt ? match.dom : match.ext);
}

// la confrontation s'est-elle jouee aux tirs au but ?
function auxTab(match) {
  var r = match.matchRetour;
  return estJoue(match) && match.butsDom + (r ? r.butsExt : 0) == match.butsExt + (r ? r.butsDom : 0);
}

// exempts : equipes qui entrent au deuxieme tour ; le premier est alors un tour de barrages,
// dont le vainqueur du match i affronte exempts[i].
// La deuxieme equipe de chaque paire recoit au match retour, ou au match unique.
// La finale se joue toujours en un match, sur terrain neutre.
function Coupe(equipes, competition, exempts) {
  this.computeMatches = function (equipes) {
    var matches = [];
    for (let i=0; i<equipes.length; i=i+2) {
      var finale = equipes.length == 2;
      var match = competition.allerRetour && !finale
        ? new Match(equipes[i], equipes[i+1], new Match(equipes[i+1], equipes[i]))
        : new Match(equipes[i+1], equipes[i]);
      match.terrainNeutre = finale || (!competition.allerRetour && competition.coupeTerrainNeutre);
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
// tableau : 1 et 2 ne peuvent se retrouver qu'en finale. La mieux classee recoit au match retour, ou au match unique.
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
// Le premier du groupe recoit au match retour, ou au match unique.
function tableauApresGroupes(groupes, competition) {
  var affiche = (premier, deuxieme) => [groupes[deuxieme].classement[1].equipe, groupes[premier].classement[0].equipe];

  var haut = [];
  var bas = [];
  for (let i=0; i<groupes.length; i=i+2) {
    haut.push(affiche(i, i+1));
    bas.unshift(affiche(i+1, i));
  }
  return new Coupe(haut.concat(bas).flat(), competition);
}

// Chapeaux d'une competition, equipes triees par niveau : une equipe par groupe et par chapeau (le dernier
// peut etre incomplet), 4 chapeaux de 9 en ligue ; null si le format n'en a pas.
function chapeaux(equipes, competition) {
  var taille = {groupes: competition.nbGroupes, ligue: equipes.length / 4}[competition.format];
  return taille ? Array.from({length: Math.ceil(equipes.length / taille)}, (_, i) => equipes.slice(i*taille, (i+1)*taille)) : null;
}

// Groupes d'une competition (un seul pour un championnat ou une ligue), a partir de ses equipes triees par niveau
function tirageAuSort(equipes, competition) {
  if (competition.format == 'championnat') {
    return [new Groupe(equipes, competition.groupesAllerRetour)];
  }
  var pots = chapeaux(equipes, competition);
  return competition.format == 'ligue'
    ? [new Groupe(equipes, false, tirerPhaseDeLigue(pots))]
    : tirerGroupes(pots).map(groupe => new Groupe(groupe, competition.groupesAllerRetour));
}

// Confrontations a eviter : entre clubs du meme pays d'abord, puis entre equipes de la meme federation
const MEME_PAYS = 8;
const MEME_FEDERATION = 1;

function conflit(e1, e2) {
  return (e1.pays == e2.pays ? MEME_PAYS : 0) + (e1.federation == e2.federation ? MEME_FEDERATION : 0);
}

function conflits(equipes) {
  let total = 0;
  equipes.forEach((e1, i) => equipes.slice(i+1).forEach(e2 => total += conflit(e1, e2)));
  return total;
}

// Conflits inevitables quand on repartit les equipes en nbGroupes : ceux d'une repartition egale
function conflitsInevitables(equipes, nbGroupes) {
  const paires = champ => {
    const effectifs = {};
    equipes.forEach(e => effectifs[e[champ]] = (effectifs[e[champ]] || 0) + 1);
    return Object.values(effectifs).reduce((total, n) => {
      const base = Math.floor(n / nbGroupes);
      const reste = n % nbGroupes;
      return total + reste * base * (base+1) / 2 + (nbGroupes-reste) * base * (base-1) / 2;
    }, 0);
  };
  return MEME_PAYS * paires('pays') + MEME_FEDERATION * paires('federation');
}

// Une equipe de chaque pot par groupe. On refait tout le tirage tant qu'il y a des conflits evitables, ce qui
// garde les tirages permis equiprobables. S'ils sont trop rares, on part du meilleur tirage obtenu et on
// echange des equipes d'un meme pot.
const ESSAIS_GROUPES = 1000;

function tirerGroupes(pots) {
  const nbGroupes = pots[0].length;
  const objectif = conflitsInevitables(pots.flat(), nbGroupes);
  let meilleur = null;
  let minimum = Infinity;
  for (let essai=0; essai<ESSAIS_GROUPES && minimum>objectif; ++essai) {
    const groupes = pots[0].map(() => []);
    pots.forEach(pot => {
      // pot incomplet : les groupes sans equipe sont tires au sort aussi
      const places = groupes.map((_, i) => pot[i] || null);
      shuffle(places);
      places.forEach((equipe, i) => groupes[i].push(equipe));
    });
    const total = coutGroupes(groupes);
    if (total < minimum) {
      minimum = total;
      meilleur = groupes;
    }
  }
  for (let essai=0; essai<20*ESSAIS_GROUPES && minimum>objectif; ++essai) {
    const pot = Math.floor(Math.random() * pots.length);
    const g1 = meilleur[Math.floor(Math.random() * nbGroupes)];
    const g2 = meilleur[Math.floor(Math.random() * nbGroupes)];
    const avant = coutGroupes([g1, g2]);
    [g1[pot], g2[pot]] = [g2[pot], g1[pot]];
    const ecart = coutGroupes([g1, g2]) - avant;
    if (g1 == g2 || ecart > 0) {
      [g1[pot], g2[pot]] = [g2[pot], g1[pot]];
    } else {
      minimum += ecart;
    }
  }
  return meilleur.map(groupe => groupe.filter(e => e));
}

function coutGroupes(groupes) {
  return groupes.reduce((total, groupe) => total + conflits(groupe.filter(e => e)), 0);
}

// Tableau d'une coupe, equipes triees par niveau. Comme au tennis, 1 et 2 ne peuvent se retrouver qu'en finale,
// les 4 premieres qu'en demi-finale, etc. ; au sein de chaque rang (3-4, 5-8, 9-16...) les places sont tirees au
// sort, puis echangees tant que cela eloigne les equipes du meme pays ou de la meme federation.
function tirerTableau(equipes, competition) {
  const nb = equipes.length;
  let ordre = [0];
  while (ordre.length < nb) {
    ordre = ordre.flatMap(rang => [2*ordre.length-1-rang, rang]);
  }
  // places de chaque rang
  const rangs = [];
  for (let debut=0, fin=1; debut<nb; debut=fin, fin=2*fin) {
    rangs.push(ordre.map((rang, place) => rang >= debut && rang < fin ? place : -1).filter(place => place >= 0));
  }

  const tableau = [];
  let i = 0;
  rangs.forEach(places => {
    const tirees = places.slice();
    shuffle(tirees);
    tirees.forEach(place => tableau[place] = equipes[i++]);
  });

  // un conflit au premier tour pese 4 fois plus qu'au deuxieme, 16 fois plus qu'au troisieme...
  const cout = place => tableau.reduce((total, equipe, autre) =>
    autre == place ? total : total + conflit(equipe, tableau[place]) / Math.pow(4, 31 - Math.clz32(autre ^ place)), 0);
  const echangeables = rangs.filter(places => places.length > 1);
  if (new Set(equipes.map(e => e.pays)).size > 1) {
    for (let essai=0; essai<30*nb; ++essai) {
      const place = Math.floor(Math.random() * nb);
      const places = echangeables.find(r => r.includes(place));
      if (!places) {
        continue;
      }
      const autre = places[Math.floor(Math.random() * places.length)];
      const avant = cout(place) + cout(autre);
      [tableau[place], tableau[autre]] = [tableau[autre], tableau[place]];
      if (cout(place) + cout(autre) > avant) {
        [tableau[place], tableau[autre]] = [tableau[autre], tableau[place]];
      }
    }
  }
  return new Coupe(tableau, competition);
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
  if (equipes.length % 2) {
    equipes.push(null); // l'adversaire de null est exempt
  }

  let journees = [];

  for (let i=0; i<equipes.length-1; ++i) {
    let matches = [];
    let j=0;
    while (j<equipes.length/2) {
      let equipe1 = equipes[j];
      let equipe2 = equipes[equipes.length-j-1];
      if (equipe1 && equipe2) {
        matches.push(new Match(i%2 ? equipe1 : equipe2, i%2 ? equipe2 : equipe1));
      }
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
// a l'exterieur. Autant que possible, jamais contre un club de son pays et au plus 2 clubs d'un meme pays
// etranger ; a choix egal, plutot contre une autre federation.

const MAX_MEME_PAYS = 2;
const ESSAIS_STRICTS = 1500; // tirages essayes avant de renoncer a une regle

// Les tirages ci-dessous avancent au hasard et peuvent se bloquer (ils rendent alors null) :
// on recommence, un tirage complet prend quelques millisecondes.
function tirerPhaseDeLigue(pots) {
  // 8 adversaires, 2 par pays au plus : il faut au moins 4 pays en plus du sien
  const strict = new Set(pots.flat().map(e => e.pays)).size > 4;
  for (let tirage=0; ; ++tirage) {
    const matchs = tirerAffiches(pots,
      strict && tirage < 2*ESSAIS_STRICTS, strict && tirage < ESSAIS_STRICTS);
    // certaines listes de matchs ne tiennent pas en 8 journees : on en tire une autre apres quelques essais
    for (let essai=0; matchs && essai<20; ++essai) {
      const journees = repartirEnJournees(matchs, 2*pots.length);
      if (journees) {
        shuffle(journees);
        return journees;
      }
    }
  }
}

// liste des matchs : pour chaque couple de pots, chaque equipe du premier recoit une equipe du second
// eviterPays : jamais contre un club de son pays ; limiterPays : au plus 2 clubs d'un meme pays
function tirerAffiches(pots, eviterPays, limiterPays) {
  const matchs = [];
  const adversaires = new Map(pots.flat().map(e => [e, []]));

  const sousLaLimite = (dom, ext) => adversaires.get(dom).filter(e => e.pays == ext.pays).length < MAX_MEME_PAYS
    && adversaires.get(ext).filter(e => e.pays == dom.pays).length < MAX_MEME_PAYS;
  const possible = (dom, ext) => dom != ext && !adversaires.get(dom).includes(ext) 
    && (!eviterPays || dom.pays != ext.pays) && (!limiterPays || sousLaLimite(dom, ext));

  for (const potDom of pots) {
    for (const potExt of pots) {
      const aRecevoir = potDom.slice();
      const visiteurs = potExt.slice();
      while (aRecevoir.length) {
        const [dom, choix] = plusContraint(aRecevoir, e => visiteurs.filter(v => possible(e, v)));
        if (!choix.length) {
          return null;
        }
        const minimum = Math.min(...choix.map(e => conflit(dom, e)));
        const preferes = choix.filter(e => conflit(dom, e) == minimum);
        const ext = preferes[Math.floor(Math.random() * preferes.length)];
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

// matchs des groupes puis de la phase finale (null pour ce qui n'existe pas ou n'a pas commence)
function tousLesMatchs(groupes, coupe) {
  var matchs = [];
  (groupes || []).forEach(g => g.journees.forEach(j => matchs.push(...j)));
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
