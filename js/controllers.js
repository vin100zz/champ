'use strict';

function MainCtrl($scope) {
  $scope.currentView = 'competition';
  $scope.lettres = 'ABCDEFGHIJKL'.split('');

  function montrer(vue) {
    $scope.currentView = vue;
    if (vue == 'buteurs') {
      $scope.bilan = bilanButeurs(tousLesMatchs($scope.groupes, $scope.coupe));
    }
  }

  // Navigation : une entree d'historique par ecran, pour que le geste retour d'Android
  // revienne a l'ecran precedent au lieu de quitter le site.
  function afficher(vue) {
    montrer(vue);
    history.pushState({vue: vue}, '', '#' + vue);
    window.scrollTo(0, 0);
  }

  // ecran d'une entree d'historique, s'il est encore affichable
  function vueDe(etat) {
    var vue = etat && etat.vue;
    if (!$scope.competition || !vue) {
      return 'competition';
    }
    return vue == 'coupe' && !$scope.coupe ? 'groupe' : vue;
  }

  window.addEventListener('popstate', function (event) {
    $scope.$apply(function () {
      montrer(vueDe(event.state));
    });
    window.scrollTo(0, 0);
  });

  $scope.retour = function () {
    history.back();
  }

  $scope.voirButeurs = function () {
    afficher('buteurs');
  }

  $scope.nouvelleCompetition = function () {
    history.go(-2);
  }

  // competition
  $scope.startCompetition = function (cle) {
    $scope.cle = cle;
    $scope.competition = COMPETITIONS[cle];
    $scope.groupes = tirageAuSort($scope.competition);
    $scope.coupe = null;
    $scope.allerAuGroupe(0);
    afficher('groupe');
  }

  // groupes
  $scope.allerAuGroupe = function (index) {
    $scope.currentGroupeIndex = index;
    $scope.currentGroupe = $scope.groupes[index];
  }

  $scope.groupesTermines = function () {
    return !!$scope.groupes && $scope.groupes.every(g => g.termine());
  }

  $scope.nbGroupesTermines = function () {
    return $scope.groupes ? $scope.groupes.filter(g => g.termine()).length : 0;
  }

  $scope.aPhaseFinale = function () {
    return !!$scope.competition && !$scope.competition.equipes;
  }

  // avancement affiche sur le bouton Phase finale : groupes termines, ou journees de la phase de ligue
  $scope.avancement = function () {
    if (!$scope.groupes) {
      return '';
    }
    return $scope.competition.phaseDeLigue
      ? $scope.currentGroupe.nbJourneesTerminees() + '/' + $scope.currentGroupe.journees.length
      : $scope.nbGroupesTermines() + '/' + $scope.groupes.length;
  }

  // couleur du classement : qualifie directement, barragiste ou rien
  $scope.classeRang = function (index) {
    if (!$scope.aPhaseFinale()) {
      return '';
    }
    if ($scope.competition.phaseDeLigue) {
      return index < 8 ? 'qualifie' : (index < 24 ? 'barragiste' : '');
    }
    return index < 2 ? 'qualifie' : '';
  }

  $scope.championLigue = function () {
    if ($scope.groupes && !$scope.aPhaseFinale() && $scope.groupesTermines()) {
      return $scope.groupes[0].classement[0].equipe;
    }
    return null;
  }

  $scope.simulate = function (groupe, match) {
    if (match.butsDom != null) {
      return;
    }

    var dom = match.dom;
    var ext = match.ext;
    var score = Score.get(dom, ext, $scope.competition.terrainNeutre || match.terrainNeutre);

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
  $scope.simulateAll = function (groupe) {
    groupe.journees.forEach(j => j.forEach(m => $scope.simulate(groupe, m)));
  }

  // premiere journee pas encore terminee
  $scope.prochaineJournee = function () {
    return $scope.currentGroupe ? $scope.currentGroupe.journees.findIndex(j => j.some(m => m.butsDom == null)) : -1;
  }

  $scope.simulerJournee = function () {
    var journee = $scope.currentGroupe.journees[$scope.prochaineJournee()];
    if (journee) {
      journee.forEach(m => $scope.simulate($scope.currentGroupe, m));
    }
  }

  $scope.simulerTout = function () {
    $scope.groupes.forEach(groupe => $scope.simulateAll(groupe));
  }

  // gagnant en gras, perdant grise (rien en cas de nul)
  $scope.classeMatch = function (match, equipe) {
    if (match.butsDom == null || match.butsDom == match.butsExt) {
      return '';
    }
    var gagnant = match.butsDom > match.butsExt ? match.dom : match.ext;
    return gagnant == equipe ? 'gagnant' : 'perdant';
  }

  // tableau final
  $scope.goToTableauFinal = function () {
    if (!$scope.groupesTermines()) {
      return;
    }
    if (!$scope.coupe && $scope.competition.phaseDeLigue) {
      $scope.coupe = tableauApresLigue($scope.currentGroupe.classement, $scope.competition);
    }
    if (!$scope.coupe) {
      var nbQualified = $scope.groupes.length * 2;
      var qualified = [];
      $scope.groupes.forEach((groupe, index) => {
        qualified[index] = groupe.classement[index%2 ? 1 : 0].equipe;
        qualified[nbQualified-index-1] = groupe.classement[index%2 ? 0 : 1].equipe;
      });
      $scope.coupe = new Coupe(qualified, $scope.competition);
    }
    afficher('coupe');
  }

  // le tour suivant se cree tout seul quand le tour en cours est fini
  function avancer() {
    var tour = $scope.coupe.dernierTour();
    if (tour.length > 1 && tourTermine(tour)) {
      $scope.coupe.computeNextRound();
    }
  }

  $scope.simulerMatchCoupe = function (match) {
    $scope.simulate(null, match);
    avancer();
  }

  $scope.simulerTour = function () {
    $scope.coupe.dernierTour().forEach(match => {
      $scope.simulate(null, match);
      if (match.matchRetour) {
        $scope.simulate(null, match.matchRetour);
      }
    });
    avancer();
  }

  $scope.nomDuTour = function (round) {
    if ($scope.coupe.exempts && round == $scope.coupe.rounds[0]) {
      return 'Barrages';
    }
    return {16: 'Seizièmes de finale', 8: 'Huitièmes de finale', 4: 'Quarts de finale', 2: 'Demi-finales', 1: 'Finale'}[round.length];
  }

  $scope.champion = function () {
    return $scope.coupe ? $scope.coupe.champion() : null;
  }

  // qualifie en gras, elimine grise, une fois la confrontation jouee
  $scope.classeCoupe = function (confrontation, equipe) {
    var q = qualifie(confrontation);
    return q ? (q == equipe ? 'gagnant' : 'perdant') : '';
  }

  // "t.a.b." a cote de l'equipe qualifiee aux tirs au but
  $scope.tab = function (confrontation, equipe) {
    return auxTab(confrontation) && qualifie(confrontation) == equipe;
  }

  // Page rafraichie : on reprend la competition et l'ecran affiche (le navigateur a garde
  // l'historique, donc le retour marche toujours).
  var partie = lireSauvegarde();
  if (partie) {
    $scope.cle = partie.cle;
    $scope.competition = COMPETITIONS[partie.cle];
    $scope.groupes = partie.groupes;
    $scope.coupe = partie.coupe;
    $scope.allerAuGroupe(partie.currentGroupeIndex);
  }
  montrer(vueDe(history.state));
  if ($scope.currentView == 'competition') {
    history.replaceState({vue: 'competition'}, '', location.pathname + location.search);
  }

  // on enregistre quand la page est quittee ou passe en arriere-plan
  function enregistrer() {
    if ($scope.competition) {
      sauvegarder({
        cle: $scope.cle,
        groupes: $scope.groupes,
        currentGroupeIndex: $scope.currentGroupeIndex,
        coupe: $scope.coupe
      });
    }
  }
  window.addEventListener('pagehide', enregistrer);
  document.addEventListener('visibilitychange', function () {
    if (document.visibilityState == 'hidden') {
      enregistrer();
    }
  });
}
