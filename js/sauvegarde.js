'use strict';

// Sauvegarde de la competition en cours dans l'onglet (sessionStorage), pour la retrouver
// apres un rafraichissement de la page. Les equipes sont enregistrees par leur
// identifiant et reprises du catalogue de js/generateur.js a la lecture.

var CLE_SAUVEGARDE = 'champ';

function sauvegarder(partie) {
  try {
    sessionStorage.setItem(CLE_SAUVEGARDE, JSON.stringify(partie, (cle, valeur) =>
      valeur instanceof Equipe ? {idEquipe: valeur.id} : valeur));
  } catch (e) {
    // stockage indisponible ou plein : on joue sans sauvegarde
  }
}

// {choix, reglages, equipes, groupes, currentGroupeIndex, coupe}, ou null s'il n'y a rien a reprendre
function lireSauvegarde() {
  try {
    var texte = sessionStorage.getItem(CLE_SAUVEGARDE);
    if (!texte) {
      return null;
    }
    var partie = JSON.parse(texte, (cle, valeur) => {
      if (!valeur || !valeur.idEquipe) {
        return valeur;
      }
      if (!CATALOGUE.parId[valeur.idEquipe]) {
        throw new Error('equipe disparue : ' + valeur.idEquipe);
      }
      return CATALOGUE.parId[valeur.idEquipe];
    });
    if (!partie.reglages) {
      return null; // enregistree par une ancienne version du site
    }

    partie.groupes = partie.groupes && partie.groupes.map(g => {
      var groupe = Object.assign(Object.create(Groupe.prototype), g);
      groupe.computeClassement(); // le classement partage les objets de statsEquipes
      return groupe;
    });
    if (partie.coupe) {
      partie.coupe = Object.assign(new Coupe([], creerCompetition(partie.reglages)), partie.coupe);
    }
    return partie;
  } catch (e) {
    return null; // sauvegarde illisible, ou equipes modifiees depuis
  }
}
