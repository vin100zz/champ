'use strict';

// Tirage des buteurs d'un match, parmi l'effectif de l'equipe (js/joueurs.js).
//
// Chaque joueur a un poids : poste x (niveau / niveau du meilleur joueur de l'equipe) ^ 6.
// Resultat : Mbappe marque environ 24 % des buts de la France, Dembele 29 % de ceux du PSG,
// les defenseurs environ 8 % des buts. Sur une Coupe du Monde, le meilleur buteur marque 5 a 7 buts.

var POIDS_POSTE = {D: 1, M: 2.5, O: 5, A: 8}; // defenseur, milieu, milieu offensif ou ailier, attaquant
var EFFET_NIVEAU = 6;

// "Olise, Mbappé (2)" ; vide si l'equipe ne marque pas ou n'a pas de joueurs connus
function tirerButeurs(equipe, nbButs) {
  var joueurs = JOUEURS[equipe.nom];
  if (!nbButs || !joueurs || !joueurs.length) {
    return '';
  }

  var meilleur = Math.max.apply(null, joueurs.map(j => j[2]));
  var poids = joueurs.map(j => POIDS_POSTE[j[1]] * Math.pow(j[2] / meilleur, EFFET_NIVEAU));
  var total = poids.reduce((a, b) => a + b, 0);

  var buts = {};
  var ordre = [];
  for (var b = 0; b < nbButs; ++b) {
    var tirage = Math.random() * total;
    var i = 0;
    while (i < joueurs.length - 1 && tirage >= poids[i]) {
      tirage -= poids[i];
      ++i;
    }
    var nom = joueurs[i][0];
    if (!buts[nom]) {
      buts[nom] = 0;
      ordre.push(nom);
    }
    buts[nom]++;
  }

  return ordre.map(nom => buts[nom] > 1 ? nom + ' (' + buts[nom] + ')' : nom).join(', ');
}

// Classement des buteurs d'une liste de matchs :
// {matchs: joues, buts: marques, classement: [{nom, equipe, buts, rang, exAequo}]}
// exAequo : meme rang que le joueur precedent. Les homonymes d'une meme equipe sont confondus.
function bilanButeurs(matchs) {
  var joues = matchs.filter(m => m.butsDom != null);
  var buteurs = {};

  function compter(texte, equipe) {
    if (!texte) {
      return;
    }
    texte.split(', ').forEach(t => {
      var [, nom, nb] = t.match(/^(.*?)(?: \((\d+)\))?$/); // "Mbappé (2)"
      var cle = equipe.nom + '|' + nom;
      buteurs[cle] = buteurs[cle] || {nom: nom, equipe: equipe, buts: 0};
      buteurs[cle].buts += Number(nb || 1);
    });
  }

  joues.forEach(m => {
    compter(m.buteursDom, m.dom);
    compter(m.buteursExt, m.ext);
  });

  var classement = Object.values(buteurs).sort((a, b) => b.buts - a.buts || a.nom.localeCompare(b.nom, 'fr'));
  classement.forEach((b, i) => {
    var precedent = classement[i-1];
    b.exAequo = !!precedent && precedent.buts == b.buts;
    b.rang = b.exAequo ? precedent.rang : i + 1;
  });

  return {
    matchs: joues.length,
    buts: joues.reduce((total, m) => total + m.butsDom + m.butsExt, 0),
    classement: classement
  };
}
