'use strict';

// Sauvegarde de la competition en cours dans l'onglet (sessionStorage), pour la retrouver
// apres un rafraichissement de la page. Les equipes sont enregistrees par leur nom et
// reprises de js/competitions.js a la lecture.

var CLE_SAUVEGARDE = 'champ';

function sauvegarder(partie) {
  try {
    sessionStorage.setItem(CLE_SAUVEGARDE, JSON.stringify(partie, (cle, valeur) => {
      if (cle.startsWith('$$')) {
        return undefined; // identifiants internes d'Angular
      }
      return valeur instanceof Equipe ? {nomEquipe: valeur.nom} : valeur;
    }));
  } catch (e) {
    // stockage indisponible ou plein : on joue sans sauvegarde
  }
}

// {cle, groupes, currentGroupeIndex, coupe}, ou null s'il n'y a rien a reprendre
function lireSauvegarde() {
  try {
    var texte = sessionStorage.getItem(CLE_SAUVEGARDE);
    if (!texte) {
      return null;
    }
    var competition = COMPETITIONS[JSON.parse(texte).cle];
    var equipes = {};
    (competition.equipes || [].concat(...competition.pots)).forEach(e => equipes[e.nom] = e);

    var partie = JSON.parse(texte, (cle, valeur) => {
      if (!valeur || !valeur.nomEquipe) {
        return valeur;
      }
      if (!equipes[valeur.nomEquipe]) {
        throw new Error('equipe disparue : ' + valeur.nomEquipe);
      }
      return equipes[valeur.nomEquipe];
    });

    partie.groupes = partie.groupes.map(g => {
      var groupe = Object.assign(Object.create(Groupe.prototype), g);
      groupe.computeClassement(); // le classement partage les objets de statsEquipes
      return groupe;
    });
    if (partie.coupe) {
      partie.coupe = Object.assign(new Coupe([], competition), partie.coupe);
    }
    return partie;
  } catch (e) {
    return null; // sauvegarde illisible, ou equipes modifiees depuis
  }
}
