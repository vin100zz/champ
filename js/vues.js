'use strict';

// Affichage : chaque ecran est une fonction qui rend son HTML a partir de l'etat de js/app.js.
// Les boutons portent un data-action (et les indices utiles), traite par js/app.js.

var LETTRES = 'ABCDEFGHIJKL'.split('');

var ICONE_RETOUR = '<svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg>';
var ICONE_BALLON = '<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><circle cx="12" cy="12" r="9.5"/><path d="M12 8l4 2.9-1.5 4.7h-5L8 10.9zM12 8V2.8M16 10.9l5-1.6M14.5 15.6l3 4.2M9.5 15.6l-3 4.2M8 10.9L3 9.3"/></svg>';

// Outils

function echapper(texte) {
  return String(texte).replace(/[&<>"]/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;'}[c]));
}

// attribut present seulement si la condition est vraie : si(termine, 'disabled')
function si(condition, attribut) {
  return condition ? ' ' + attribut : '';
}

// Remplace le contenu d'un element en ne touchant que ce qui a change : les boutons restent
// en place, donc le focus du clavier et le defilement aussi. Les elements sont compares par
// position : ceux qui apparaissent en cours de route sont donc plutot caches avec "hidden".
function actualiser(element, html) {
  var modele = document.createElement('template');
  modele.innerHTML = html;
  fusionner(element, modele.content);
}

function fusionner(ancien, nouveau) {
  var anciens = Array.from(ancien.childNodes);
  var nouveaux = Array.from(nouveau.childNodes);

  nouveaux.forEach((n, i) => {
    var a = anciens[i];
    if (!a) {
      ancien.appendChild(n);
    } else if (a.nodeName != n.nodeName) {
      a.replaceWith(n);
    } else if (n.nodeType == Node.ELEMENT_NODE) {
      Array.from(a.attributes).filter(attr => !n.hasAttribute(attr.name)).forEach(attr => a.removeAttribute(attr.name));
      Array.from(n.attributes).filter(attr => a.getAttribute(attr.name) != attr.value).forEach(attr => a.setAttribute(attr.name, attr.value));
      fusionner(a, n);
    } else if (a.data != n.data) {
      a.data = n.data;
    }
  });
  anciens.slice(nouveaux.length).forEach(a => a.remove());
}

// Morceaux communs

function vueEntete(titre, complement) {
  return `<header class="entete">
    <button data-action="retour" class="retour" aria-label="Retour">${ICONE_RETOUR}</button>
    <h1>${echapper(titre)}</h1>
    ${complement}
  </header>`;
}

var ACCES_BUTEURS = `<button data-action="voirButeurs" class="acces-buteurs">${ICONE_BALLON} Buteurs</button>`;

// drapeau ou maillot, s'il y en a un
function vueEmbleme(equipe) {
  return (equipe.flag ? `<span class="fflag fflag-${equipe.flag} ff-lg"></span>` : '')
    + (equipe.maillot ? `<span class="maillot" style="background: ${echapper(equipe.maillot)}"></span>` : '');
}

function vueNom(equipe) {
  return `<span class="nom-equipe">${echapper(equipe.nom)}</span>`;
}

// attributs : data-action et indices du match ; classeDe(equipe) : gagnant, perdant ou rien ;
// tabDe(equipe) : qualifiee aux tirs au but ?
function vueMatch(match, attributs, classeDe, tabDe) {
  var joue = match.butsDom != null;
  var tab = equipe => tabDe(equipe) ? '<small class="tab">t.a.b.</small>' : '';
  return `<button ${attributs} class="match"${si(joue, 'disabled')}>
    <span class="equipe equipe-dom ${classeDe(match.dom)}">${tab(match.dom)}${vueNom(match.dom)}${vueEmbleme(match.dom)}</span>
    ${joue ? `<span class="score">${match.butsDom} – ${match.butsExt}</span>` : '<span class="score jouer">Jouer</span>'}
    <span class="equipe equipe-ext ${classeDe(match.ext)}">${vueEmbleme(match.ext)}${vueNom(match.ext)}${tab(match.ext)}</span>
    ${match.buteursDom ? `<span class="buteurs buteurs-dom">${echapper(match.buteursDom)}</span>` : ''}
    ${match.buteursExt ? `<span class="buteurs buteurs-ext">${echapper(match.buteursExt)}</span>` : ''}
  </button>`;
}

function vueChampion(competition, equipe) {
  return `<div class="champion"${si(!equipe, 'hidden')}>
    ${equipe ? `<span>${echapper(competition.titreChampion)}</span>
    <strong>${vueEmbleme(equipe)} ${echapper(equipe.nom)}</strong>` : ''}
  </div>`;
}

// Groupes (ou championnat)

// couleur du classement : qualifie directement, barragiste ou rien
function classeRang(competition, index) {
  if (!aPhaseFinale(competition)) {
    return '';
  }
  if (competition.phaseDeLigue) {
    return index < 8 ? 'qualifie' : (index < 24 ? 'barragiste' : '');
  }
  return index < 2 ? 'qualifie' : '';
}

// gagnant en gras, perdant grise (rien en cas de nul)
function classeMatch(match, equipe) {
  if (match.butsDom == null || match.butsDom == match.butsExt) {
    return '';
  }
  var gagnant = match.butsDom > match.butsExt ? match.dom : match.ext;
  return gagnant == equipe ? 'gagnant' : 'perdant';
}

function vueClassement(competition, classement) {
  return `<table class="classement"><tbody>
    <tr><th>#</th><th class="nom">Équipe</th><th>Pts</th><th>J</th><th>V</th><th>N</th><th>D</th><th>BP</th><th>BC</th><th>GA</th></tr>
    ${classement.map((stat, i) => `<tr class="${classeRang(competition, i)}">
      <td>${i+1}</td>
      <td class="nom"><span class="equipe">${vueEmbleme(stat.equipe)}${vueNom(stat.equipe)}</span></td>
      <td class="pts">${stat.v*3 + stat.n}</td>
      <td>${stat.v + stat.n + stat.d}</td>
      <td>${stat.v}</td>
      <td>${stat.n}</td>
      <td>${stat.d}</td>
      <td>${stat.bp}</td>
      <td>${stat.bc}</td>
      <td>${stat.bp > stat.bc ? '+' : ''}${stat.bp - stat.bc}</td>
    </tr>`).join('')}
  </tbody></table>`;
}

function vueGroupe(etat) {
  var competition = etat.competition;
  var groupes = etat.groupes;
  var index = etat.currentGroupeIndex;
  var groupe = groupes[index];
  var nbTermines = groupes.filter(g => g.termine()).length;
  var termines = nbTermines == groupes.length;
  var plusieurs = groupes.length > 1;
  var champion = termines && !aPhaseFinale(competition) ? groupe.classement[0].equipe : null;

  // avancement affiche sur le bouton Phase finale : groupes termines, ou journees de la phase de ligue
  var avancement = competition.phaseDeLigue
    ? groupe.nbJourneesTerminees() + '/' + groupe.journees.length
    : nbTermines + '/' + groupes.length;

  return `${vueEntete(competition.nom, ACCES_BUTEURS)}

  ${plusieurs ? `<nav class="onglets" aria-label="Groupes">
    ${groupes.map((g, i) => `<button data-action="allerAuGroupe" data-groupe="${i}"
      class="${i == index ? 'actif' : ''} ${g.termine() ? 'fini' : ''}">${LETTRES[i]}</button>`).join('')}
  </nav>` : ''}

  <div class="contenu">
    ${vueChampion(competition, champion)}
    ${vueClassement(competition, groupe.classement)}
    ${competition.phaseDeLigue ? `<p class="legende">
      <span class="qualifie">Huitièmes de finale</span>
      <span class="barragiste">Barrages</span>
    </p>` : ''}
    ${groupe.journees.map((journee, j) => `<div class="journee">
      <h2 class="journee-name">Journée ${j+1}</h2>
      ${journee.map((match, m) => vueMatch(match, `data-action="jouerMatch" data-journee="${j}" data-match="${m}"`,
        equipe => classeMatch(match, equipe), () => false)).join('')}
    </div>`).join('')}
  </div>

  <footer class="actions">
    ${plusieurs ? `<button data-action="simulerGroupe"${si(groupe.termine(), 'disabled')}>Simuler ${LETTRES[index]}</button>` : ''}
    ${competition.phaseDeLigue ? `<button data-action="simulerJournee"${si(termines, 'disabled')}>Simuler ${termines ? '' : 'J' + (groupe.prochaineJournee() + 1)}</button>` : ''}
    <button data-action="simulerTout"${si(termines, 'disabled')}>Tout simuler</button>
    ${aPhaseFinale(competition) ? `<button data-action="goToTableauFinal" class="principal"${si(!termines, 'disabled')}>Phase finale ${termines ? '' : `<small>${avancement}</small>`}</button>` : ''}
  </footer>`;
}

// Phase finale

function nomDuTour(coupe, round) {
  if (coupe.exempts && round == coupe.rounds[0]) {
    return 'Barrages';
  }
  return {16: 'Seizièmes de finale', 8: 'Huitièmes de finale', 4: 'Quarts de finale', 2: 'Demi-finales', 1: 'Finale'}[round.length];
}

function vueConfrontation(match, r, m) {
  // qualifie en gras, elimine grise, une fois la confrontation jouee
  var q = qualifie(match);
  var classeDe = equipe => q ? (q == equipe ? 'gagnant' : 'perdant') : '';
  // "t.a.b." a cote de l'equipe qualifiee aux tirs au but, sur le dernier match joue
  var tabDe = equipe => auxTab(match) && q == equipe;
  var attributs = `data-action="jouerMatchCoupe" data-round="${r}" data-match="${m}"`;

  return `<div class="confrontation">
    ${vueMatch(match, attributs, classeDe, match.matchRetour ? () => false : tabDe)}
    ${match.matchRetour ? vueMatch(match.matchRetour, attributs + ' data-retour', classeDe, tabDe) : ''}
  </div>`;
}

function vueCoupe(etat) {
  var coupe = etat.coupe;
  var champion = coupe.champion();

  return `${vueEntete('Phase finale', ACCES_BUTEURS)}

  <div class="contenu">
    ${coupe.rounds.map((round, r) => `<div class="journee">
      <h2 class="journee-name">${nomDuTour(coupe, round)}</h2>
      ${round.map((match, m) => vueConfrontation(match, r, m)).join('')}
    </div>`).join('')}
    ${vueChampion(etat.competition, champion)}
  </div>

  <footer class="actions">
    <button data-action="simulerTour" class="principal"${si(champion, 'hidden')}>Simuler le tour</button>
    <button data-action="nouvelleCompetition" class="principal"${si(!champion, 'hidden')}>Nouvelle compétition</button>
  </footer>`;
}

// Classement des buteurs

function vueButeurs(etat) {
  var bilan = bilanButeurs(tousLesMatchs(etat.groupes, etat.coupe));
  var pluriel = n => n > 1 ? 's' : '';

  return `${vueEntete('Buteurs', bilan.buts
    ? `<span class="bilan">${bilan.buts} but${pluriel(bilan.buts)} en ${bilan.matchs} match${pluriel(bilan.matchs)}</span>` : '')}

  <div class="contenu">
    ${bilan.classement.length ? `<table class="classement classement-buteurs"><tbody>
      <tr><th>#</th><th class="joueur">Joueur</th><th class="club">Équipe</th><th>Buts</th></tr>
      ${bilan.classement.map(b => `<tr class="${b.rang == 1 ? 'premier' : ''}">
        <td>${b.exAequo ? '' : b.rang}</td>
        <td class="joueur">${echapper(b.nom)}</td>
        <td class="club"><span class="equipe">${vueEmbleme(b.equipe)}${vueNom(b.equipe)}</span></td>
        <td class="pts">${b.buts}</td>
      </tr>`).join('')}
    </tbody></table>` : '<p class="vide">Aucun buteur pour l\'instant.</p>'}
  </div>`;
}
