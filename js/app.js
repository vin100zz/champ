'use strict';

// Etat de l'application, navigation et actions des boutons. L'affichage est dans js/vues.js.

(function () {
  var etat = {
    vue: 'competition', // competition, equipes, groupe, coupe ou buteurs : id de la section affichee
    reglages: Object.assign({}, REGLAGES_PAR_DEFAUT), // ecran d'accueil : voir js/generateur.js
    reglagesTires: null, // ceux de la competition en cours
    competition: null,  // null tant qu'aucune equipe n'a ete tiree
    equipes: null,      // de la plus forte a la plus faible
    groupes: null,      // null tant que la competition n'a pas commence, et dans une coupe
    currentGroupeIndex: 0,
    coupe: null         // null tant que la phase finale n'a pas commence
  };

  var VUES = {competition: vueReglages, equipes: vueEquipes, groupe: vueGroupe, coupe: vueCoupe, buteurs: vueButeurs};

  function rafraichir() {
    document.querySelectorAll('section.vue').forEach(section => section.hidden = section.id != etat.vue);
    var section = document.getElementById(etat.vue);
    actualiser(section, VUES[etat.vue](etat));
    // la valeur d'un champ deja manipule ne suit plus son HTML
    section.querySelectorAll('[data-valeur]').forEach(champ => champ.value = champ.dataset.valeur);
  }

  // Navigation : une entree d'historique par ecran, pour que le geste retour d'Android
  // revienne a l'ecran precedent au lieu de quitter le site. rang : nombre d'ecrans depuis l'accueil.
  function rangCourant() {
    return history.state && history.state.rang || 0;
  }

  // l'ecran, et les deux volets d'un ecran partage, qui defilent separement
  function remonter() {
    window.scrollTo(0, 0);
    document.querySelectorAll('.volet').forEach(volet => volet.scrollTop = 0);
  }

  function afficher(vue) {
    etat.vue = vue;
    rafraichir();
    history.pushState({vue: vue, rang: rangCourant() + 1}, '', '#' + vue);
    remonter();
  }

  // ecran d'une entree d'historique, ou le plus proche encore affichable (equipes retirees entre-temps)
  function vueDe(entree) {
    var vue = entree && entree.vue;
    if (!etat.competition || !vue) {
      return 'competition';
    }
    if (vue == 'coupe' && !etat.coupe) {
      vue = 'groupe';
    }
    if ((vue == 'groupe' && !etat.groupes) || (vue == 'buteurs' && !etat.groupes && !etat.coupe)) {
      vue = 'equipes';
    }
    return vue;
  }

  window.addEventListener('popstate', function (event) {
    etat.vue = vueDe(event.state);
    rafraichir();
    remonter();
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
    var score = Score.get(dom, ext, (groupe && etat.competition.terrainNeutre) || match.terrainNeutre);

    match.butsDom = score.dom;
    match.butsExt = score.ext;
    match.equipeTab = score.equipeTab;
    match.buteursDom = tirerButeurs(dom, score.dom);
    match.buteursExt = tirerButeurs(ext, score.ext);

    if (groupe) {
      var statsDom = groupe.statsEquipes[dom.id];
      var statsExt = groupe.statsEquipes[ext.id];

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

  // un reglage change a la main : ce n'est plus tout a fait le modele choisi
  function regler(valeurs) {
    Object.assign(etat.reglages, {modele: null}, valeurs);
  }

  // Actions des boutons : data-action="nom", les autres data-* du bouton sont en parametre
  var ACTIONS = {
    retour: () => history.back(),

    voirButeurs: () => afficher('buteurs'),

    nouvelleCompetition: () => history.go(-rangCourant()),

    // reglages
    choisirModele: ({modele}) => etat.reglages = reglagesDuModele(modele),

    regler: ({valeurs}) => regler(JSON.parse(valeurs)),

    basculerFederation: ({federation}) => {
      var {pays, federations} = etat.reglages;
      if (pays) {
        regler({pays: null, federations: [federation]});
      } else if (!federations.includes(federation)) {
        regler({federations: Object.keys(FEDERATIONS).filter(f => f == federation || federations.includes(f))});
      } else if (federations.length > 1) {
        regler({federations: federations.filter(f => f != federation)});
      }
    },

    // equipes
    tirerEquipes: () => {
      var reglages = ajuster(etat.reglages);
      etat.competition = creerCompetition(reglages);
      etat.equipes = tirerEquipes(reglages);
      etat.reglagesTires = reglages;
      etat.groupes = null;
      etat.coupe = null;
      etat.currentGroupeIndex = 0;
      if (etat.vue != 'equipes') {
        afficher('equipes');
      }
    },

    // tire les groupes ou le tableau, sauf si on revient a une competition commencee
    jouer: () => {
      if (etat.competition.format == 'coupe') {
        etat.coupe = etat.coupe || tirerTableau(etat.equipes, etat.competition);
        afficher('coupe');
      } else {
        etat.groupes = etat.groupes || tirageAuSort(etat.equipes, etat.competition);
        afficher('groupe');
      }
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
        etat.coupe = etat.competition.format == 'ligue'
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

  // champs des reglages : data-reglage="nom"
  document.addEventListener('input', function (event) {
    var {reglage} = event.target.dataset;
    if (reglage) {
      var valeur = event.target.value;
      regler({[reglage]: reglage == 'temperature' ? Number(valeur) : valeur || null});
      if (!etat.reglages.pays && !etat.reglages.federations.length) {
        etat.reglages.federations = ['Europe']; // plus de pays choisi : il faut au moins une federation
      }
      rafraichir();
    }
  });

  // Page rafraichie : on reprend la competition et l'ecran affiche (le navigateur a garde
  // l'historique, donc le retour marche toujours).
  var partie = lireSauvegarde();
  if (partie) {
    etat.reglages = partie.choix;
    etat.reglagesTires = partie.reglages;
    etat.competition = creerCompetition(partie.reglages);
    etat.equipes = partie.equipes;
    etat.groupes = partie.groupes;
    etat.coupe = partie.coupe;
    etat.currentGroupeIndex = partie.currentGroupeIndex;
  }
  etat.vue = vueDe(history.state);
  rafraichir();
  if (etat.vue == 'competition') {
    history.replaceState({vue: 'competition', rang: 0}, '', location.pathname + location.search);
  }

  // on enregistre quand la page est quittee ou passe en arriere-plan
  function enregistrer() {
    if (etat.competition) {
      sauvegarder({
        choix: etat.reglages,           // sur l'ecran d'accueil
        reglages: etat.reglagesTires,   // de la competition en cours
        equipes: etat.equipes,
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
