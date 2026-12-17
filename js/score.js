'use strict';

var Score = {};

/*

Modele de Poisson (le modele classique des scores de foot) :
chaque equipe marque un nombre de buts tire selon une loi de Poisson,
dont la moyenne depend de l'ecart de niveau et de l'avantage du terrain.
Une "forme du jour" tiree au hasard ajoute un peu de surprises.

Resultats obtenus (victoire - nul - defaite, sur 200 000 matchs) :
  niveaux egaux, terrain neutre : 38% - 24% - 38%, 2,8 buts par match, 1-1 le plus frequent
  niveaux egaux, a domicile     : 45% - 23% - 32%
  +3 niveaux, terrain neutre    : 53% - 22% - 25%
  +6 niveaux, terrain neutre    : 67% - 18% - 15%
  +10 niveaux, terrain neutre   : 82% - 11% -  6%, 2-0 et 3-0 les plus frequents
  +16 niveaux, terrain neutre   : 95% -  4% -  1%, 4-0 et 3-0 les plus frequents

*/

var BUTS_MOYENS = 1.35;     // buts par equipe entre deux equipes de meme niveau
var POIDS_NIVEAU = 0.16;    // effet d'un niveau d'ecart sur les buts attendus
var AVANTAGE_TERRAIN = 0.22; // environ 1,5 but a domicile contre 1,2 a l'exterieur
var ECART_MAX = 15;         // au-dela, l'ecart ne compte plus (evite les scores fleuves)
var FORME_DU_JOUR = 4;      // chaque equipe joue entre -4 et +4 niveaux de son niveau (jour sans ou jour de gloire)

// nombre de buts tire selon une loi de Poisson de moyenne lambda
function tirerButs(lambda) {
  var limite = Math.exp(-lambda);
  var buts = 0;
  var p = Math.random();
  while (p > limite) {
    buts++;
    p *= Math.random();
  }
  return buts;
}

// bonus ou malus de niveau tire au hasard pour un match
function formeDuJour() {
  return (Math.random() * 2 - 1) * FORME_DU_JOUR;
}

Score.get = function (equipeDom, equipeExt, competition) {
  // tirs au but : tirage a part, a pile ou face
  var equipeTab = Math.random() < 0.5 ? equipeDom : equipeExt;

  var niveauDom = equipeDom.niveau + formeDuJour();
  var niveauExt = equipeExt.niveau + formeDuJour();
  var diffNiveau = Math.max(-ECART_MAX, Math.min(ECART_MAX, niveauDom - niveauExt));
  var avantage = competition.terrainNeutre ? 0 : AVANTAGE_TERRAIN;
  var force = (POIDS_NIVEAU * diffNiveau + avantage) / 2;

  return {
    dom: tirerButs(BUTS_MOYENS * Math.exp(force)),
    ext: tirerButs(BUTS_MOYENS * Math.exp(-force)),
    equipeTab: equipeTab
  };
};
