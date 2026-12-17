'use strict';

var Score = {};

/*

Probabilite de victoire - nul - defaite:
[+10] 85 - 10 - 5
  [0] 35 - 40 - 25
[-10] 10 - 15 - 75

Probas cumulees d'ecart de score pour une diff de niveau de +10, 0 et -10
(on interpole entre deux lignes selon la diff de niveau).

*/

var probas = [
// [+7,  +6, +5, +4, +3, +2, +1,  0,   -1,  -2,  -3,  -4,  -5]
   [ 4,  10, 20, 32, 49, 71, 98, 99, 99.5, 100, 100, 100, 100],
   [ 0,   0,  0,  0,  5, 15, 35, 75,   90, 100, 100, 100, 100],
   [ 0,   0,  0,  0,  0,  2,  6, 12,   30,  60,  80,  90, 100]
];

Score.get = function (equipeDom, equipeExt, competition) {
  var yRnd = Math.floor(Math.random() * 1000) / 10;

  // tirs au but : tirage a part, a pile ou face (sinon le vainqueur depend du score tire)
  var equipeTab = Math.random() < 0.5 ? equipeDom : equipeExt;

  var diffNiveau = Math.max(-10, Math.min(10, equipeDom.niveau - equipeExt.niveau));

  // terrain neutre : la meilleure equipe prend la ligne "domicile"
  var teamsSwapped = false;
  if (competition.terrainNeutre && diffNiveau < 0) {
    var tmp = equipeDom;
    equipeDom = equipeExt;
    equipeExt = tmp;
    diffNiveau = -diffNiveau;
    teamsSwapped = true;
  }

  var max = probas[diffNiveau >= 0 ? 0 : 1];
  var min = probas[diffNiveau >= 0 ? 1 : 2];

  var diffNiveauFromTenToZero = diffNiveau >= 0 ? diffNiveau : (10 - Math.abs(diffNiveau));

  var nbEcarts = probas[0].length;

  var bases = [0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 1, 1, 1, 1, 1, 2, 2, 2, 3];
  var base = bases[Math.floor(Math.random() * bases.length)];

  var ecart = 7 - nbEcarts;

  for (var i = 0; i < nbEcarts; ++i) {
    var yLimite = (max[i] - min[i]) / 10 * diffNiveauFromTenToZero + min[i];
    if (yRnd < yLimite) {
      ecart = 7 - i;
      break;
    }
  }

  var butsDom = ecart >= 0 ? ecart + base : base;
  var butsExt = ecart <= 0 ? -ecart + base : base;

  if (teamsSwapped) {
    return {dom: butsExt, ext: butsDom, equipeTab: equipeTab};
  }
  return {dom: butsDom, ext: butsExt, equipeTab: equipeTab};
};
