'use strict';

// Etat de l'application, navigation et actions des boutons. L'affichage est dans js/vues.js.

(function () {
  var etat = {
    vue: 'competition', // competition, groupe, coupe ou buteurs : id de la section affichee
    cle: null,          // cle de la competition dans COMPETITIONS
    competition: null,
    groupes: null,
    currentGroupeIndex: 0,
    coupe: null         // null tant que la phase finale n'a pas commence
  };

  // l'ecran de choix de la competition est fixe : il est ecrit dans index.html
  var VUES = {groupe: vueGroupe, coupe: vueCoupe, buteurs: vueButeurs};

  function rafraichir() {
    document.querySelectorAll('section.vue').forEach(section => section.hidden = section.id != etat.vue);
    if (VUES[etat.vue]) {
      actualiser(document.getElementById(etat.vue), VUES[etat.vue](etat));
    }
  }

  // Navigation : une entree d'historique par ecran, pour que le geste retour d'Android
  // revienne a l'ecran precedent au lieu de quitter le site.
  function afficher(vue) {
    etat.vue = vue;
    rafraichir();
    history.pushState({vue: vue}, '', '#' + vue);
    window.scrollTo(0, 0);
  }

  // ecran d'une entree d'historique, s'il est encore affichable
  function vueDe(entree) {
    var vue = entree && entree.vue;
    if (!etat.competition || !vue) {
      return 'competition';
    }
    return vue == 'coupe' && !etat.coupe ? 'groupe' : vue;
  }

  window.addEventListener('popstate', function (event) {
    etat.vue = vueDe(event.state);
    rafraichir();
    window.scrollTo(0, 0);
  });

  function groupeCourant() {
    return etat.groupes[etat.currentGroupeIndex];
  }

  function simulate(groupe, match) {
    if (match.butsDom != null) {
      return;
    }

    var dom = match.dom;
    var ext = match.ext;
    var score = Score.get(dom, ext, etat.competition.terrainNeutre || match.terrainNeutre);

    match.butsDom = score.dom;
    match.butsExt = score.ext;
    match.equipeTab = score.equipeTab;
    match.buteursDom = tirerButeurs(dom, score.dom);
    match.buteursExt = tirerButeurs(ext, score.ext);

    if (groupe) {
      var statsDom = groupe.statsEquipes[dom.nom];
      var statsExt = groupe.statsEquipes[ext.nom];

      statsDom.bp += score.dom;
      statsExt.bp += score.ext;
      statsDom.bc += score.ext;
      statsExt.bc += score.dom;

      if (score.dom > score.ext) {
        statsDom.v += 1;
        statsExt.d += 1;
      } else if (score.ext > score.dom) {
        statsExt.v += 1;
        statsDom.d += 1;
      } else {
        statsDom.n += 1;
        statsExt.n += 1;
      }

      groupe.computeClassement();
    }
  }

  // ne simule que les matchs pas encore joues
  function simulateAll(groupe) {
    groupe.journees.forEach(j => j.forEach(m => simulate(groupe, m)));
  }

  // le tour suivant se cree tout seul quand le tour en cours est fini
  function avancer() {
    var tour = etat.coupe.dernierTour();
    if (tour.length > 1 && tourTermine(tour)) {
      etat.coupe.computeNextRound();
    }
  }

  // Actions des boutons : data-action="nom", les autres data-* du bouton sont en parametre
  var ACTIONS = {
    retour: () => history.back(),

    voirButeurs: () => afficher('buteurs'),

    nouvelleCompetition: () => history.go(-2),

    startCompetition: ({cle}) => {
      etat.cle = cle;
      etat.competition = COMPETITIONS[cle];
      etat.groupes = tirageAuSort(etat.competition);
      etat.coupe = null;
      etat.currentGroupeIndex = 0;
      afficher('groupe');
    },

    // groupes
    allerAuGroupe: ({groupe}) => {
      etat.currentGroupeIndex = Number(groupe);
    },

    jouerMatch: ({journee, match}) => simulate(groupeCourant(), groupeCourant().journees[journee][match]),

    simulerGroupe: () => simulateAll(groupeCourant()),

    simulerJournee: () => {
      var journee = groupeCourant().journees[groupeCourant().prochaineJournee()];
      if (journee) {
        journee.forEach(m => simulate(groupeCourant(), m));
      }
    },

    simulerTout: () => etat.groupes.forEach(simulateAll),

    // tableau final
    goToTableauFinal: () => {
      if (!etat.coupe) {
        etat.coupe = etat.competition.phaseDeLigue
          ? tableauApresLigue(groupeCourant().classement, etat.competition)
          : tableauApresGroupes(etat.groupes, etat.competition);
      }
      afficher('coupe');
    },

    jouerMatchCoupe: ({round, match, retour}) => {
      var confrontation = etat.coupe.rounds[round][match];
      simulate(null, retour == null ? confrontation : confrontation.matchRetour);
      avancer();
    },

    simulerTour: () => {
      etat.coupe.dernierTour().forEach(match => {
        simulate(null, match);
        if (match.matchRetour) {
          simulate(null, match.matchRetour);
        }
      });
      avancer();
    }
  };

  document.addEventListener('click', function (event) {
    var bouton = event.target.closest('[data-action]');
    if (bouton && !bouton.disabled) {
      ACTIONS[bouton.dataset.action](bouton.dataset);
      rafraichir();
    }
  });

  // Page rafraichie : on reprend la competition et l'ecran affiche (le navigateur a garde
  // l'historique, donc le retour marche toujours).
  var partie = lireSauvegarde();
  if (partie) {
    etat.cle = partie.cle;
    etat.competition = COMPETITIONS[partie.cle];
    etat.groupes = partie.groupes;
    etat.coupe = partie.coupe;
    etat.currentGroupeIndex = partie.currentGroupeIndex;
  }
  etat.vue = vueDe(history.state);
  rafraichir();
  if (etat.vue == 'competition') {
    history.replaceState({vue: 'competition'}, '', location.pathname + location.search);
  }

  // on enregistre quand la page est quittee ou passe en arriere-plan
  function enregistrer() {
    if (etat.competition) {
      sauvegarder({
        cle: etat.cle,
        groupes: etat.groupes,
        currentGroupeIndex: etat.currentGroupeIndex,
        coupe: etat.coupe
      });
    }
  }
  window.addEventListener('pagehide', enregistrer);
  document.addEventListener('visibilitychange', function () {
    if (document.visibilityState == 'hidden') {
      enregistrer();
    }
  });
})();
