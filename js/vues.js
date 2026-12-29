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

// pas de bouton si aucun effectif n'est connu
function vueAccesButeurs(etat) {
  return etat.equipes.some(e => JOUEURS[e.id])
    ? `<button data-action="voirButeurs" class="acces-buteurs">${ICONE_BALLON} <span>Buteurs</span></button>` : '';
}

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

// Reglages de la competition (ecran d'accueil) : le moins de texte possible, les icones ont un aria-label.
// Les boutons data-action="regler" changent les reglages donnes en JSON dans data-valeurs.

var SCHEMAS = {
  coupe: '<path d="M12 5h10v8H12M12 23h10v8H12M22 9h10v18H22M32 18h12"/>',
  championnat: '<path d="M12 6h32M12 14h32M12 22h32M12 30h32"/>',
  groupes: '<path d="M3 5h10v10H3zM17 5h10v10H17zM3 21h10v10H3zM17 21h10v10H17zM35 10h8v16h-8M43 18h10"/>',
  ligue: '<path d="M3 6h16M3 14h16M3 22h16M3 30h16M25 11h5M25 25h5M35 10h8v16h-8M43 18h10"/>'
};
var ICONE_FROID = '<svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true"><path d="M12 2v20M3.3 7l17.4 10M20.7 7L3.3 17M9.5 3.5L12 6l2.5-2.5M9.5 20.5L12 18l2.5 2.5"/></svg>';
var ICONE_CHAUD = '<svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true"><path d="M12 2.5c.8 4 5.8 6 5.8 11.5a5.8 5.8 0 0 1-11.6 0c0-2.5 1.3-4 2.300-5 .3 1.800 1 2.600 1.900 3 .2-3.500.2-6.500 1.600-9.500z"/></svg>';

function vueOption(contenu, valeurs, actif, attributs) {
  return `<button data-action="regler" data-valeurs="${echapper(JSON.stringify(valeurs))}"
    class="option" aria-pressed="${actif}"${attributs || ''}>${contenu}</button>`;
}

function vueReglages(etat) {
  var r = ajuster(etat.reglages);
  var clubs = r.type == 'clubs';
  var nombres = (cle, valeurs, nom, possible) => `<div class="options serrees" role="group" aria-label="${nom}">
    ${valeurs.map(v => vueOption(v, {[cle]: v}, r[cle] == v, si(!possible(v), 'disabled'))).join('')}
  </div>`;

  return `<header class="entete"><h1>Nouvelle compétition</h1></header>

  <div class="contenu reglages">
    <div class="bloc">
      <h2>Modèle</h2>
      <div class="modeles">
        ${Object.keys(MODELES).map(m => `<button data-action="choisirModele" data-modele="${m}" class="modele"
      aria-pressed="${r.modele == m}" aria-label="${MODELES[m].nom}"><img src="img/${m}.png" alt="" width="40" height="40"></button>`).join('')}
      </div>
    </div>

    <div class="bloc">
      <h2>Équipes</h2>
      <div class="options deux">
        ${vueOption('Clubs', {type: 'clubs'}, clubs)}
        ${vueOption('Sélections', {type: 'selections', pays: null}, !clubs)}
      </div>
      <div class="options trois" role="group" aria-label="Fédérations">
        ${Object.keys(FEDERATIONS).map(f => `<button data-action="basculerFederation" data-federation="${f}" class="option"
          aria-pressed="${!r.pays && r.federations.includes(f)}">${FEDERATIONS[f].nom}</button>`).join('')}
      </div>
      <select data-reglage="pays" class="option${r.pays ? ' actif' : ''}" aria-label="Pays" data-valeur="${r.pays || ''}"${si(!clubs, 'hidden')}>
        <option value="">Un pays</option>
        ${paysProposes().map(p => `<option value="${p}">${echapper(NATIONS[p][0])}</option>`).join('')}
      </select>
    </div>

    <div class="bloc">
      <h2>Format</h2>
      <div class="options deux" role="group" aria-label="Format">
        ${Object.keys(SCHEMAS).map(f => vueOption(
          `<svg viewBox="0 0 56 36" width="56" height="36" aria-hidden="true">${SCHEMAS[f]}</svg>${NOMS_FORMATS[f]}`,
          {format: f}, r.format == f, ' data-format' + si(!formatPossible(f, r.disponibles), 'disabled'))).join('')}
      </div>
      <div${si(r.format != 'coupe', 'hidden')}>${nombres('taille', TAILLES_COUPE, "Nombre d'équipes", v => v <= r.disponibles)}</div>
      <div class="compteur"${si(r.format != 'championnat', 'hidden')}>
        ${vueOption('−', {nbEquipes: r.nbEquipes - 1}, false, ' aria-label="Une équipe de moins"' + si(r.nbEquipes <= MIN_EQUIPES, 'disabled'))}
        <strong>${r.nbEquipes}</strong>
        ${vueOption('+', {nbEquipes: r.nbEquipes + 1}, false, ' aria-label="Une équipe de plus"' + si(r.nbEquipes >= Math.min(MAX_CHAMPIONNAT, r.disponibles), 'disabled'))}
      </div>
      <div class="groupes"${si(r.format != 'groupes', 'hidden')}>
        ${nombres('nbGroupes', NB_GROUPES, 'Nombre de groupes', v => v * MIN_EQUIPES <= r.disponibles)}
        <span aria-hidden="true">×</span>
        ${nombres('parGroupe', TAILLES_GROUPE, 'Équipes par groupe', () => true)}
      </div>
      <div class="options deux"${si(r.format == 'championnat', 'hidden')}>
        ${vueOption('Match simple', {allerRetour: false}, !r.allerRetour)}
        ${vueOption('Aller-retour', {allerRetour: true}, r.allerRetour)}
      </div>
    </div>

    <div class="bloc">
      <h2>Température</h2>
      <div class="temperature">
        ${ICONE_FROID}
        <input type="range" min="0" max="${TEMPERATURE_MAX}" data-reglage="temperature" data-valeur="${r.temperature}" aria-label="Température">
        ${ICONE_CHAUD}
      </div>
    </div>
  </div>

  <footer class="actions">
    <button data-action="tirerEquipes" class="principal">Tirer au sort <small>${r.total} équipes</small></button>
  </footer>`;
}

// Equipes retenues, par chapeau s'il y en a

function vueEquipes(etat) {
  var pots = chapeaux(etat.equipes, etat.competition);
  var liste = equipes => `<ul class="participants">
    ${equipes.map(e => `<li class="equipe">${vueEmbleme(e)}${vueNom(e)}</li>`).join('')}
  </ul>`;

  return `${vueEntete(etat.competition.nom, `<span class="bilan">${etat.equipes.length} équipes</span>`)}

  <div class="contenu">
    ${pots ? pots.map((pot, i) => `<div>
      <h2 class="journee-name">Chapeau ${i+1}</h2>
      ${liste(pot)}
    </div>`).join('') : liste(etat.equipes)}
  </div>

  <footer class="actions">
    <button data-action="tirerEquipes"${si(etat.groupes || etat.coupe, 'hidden')}>Autre tirage</button>
    <button data-action="jouer" class="principal">Jouer</button>
  </footer>`;
}

// Groupes (ou championnat)

// couleur du classement : qualifie directement, barragiste ou rien
function classeRang(competition, index) {
  if (!aPhaseFinale(competition)) {
    return '';
  }
  if (competition.format == 'ligue') {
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

// au-dela, le classement ne laisse plus voir les matchs : l'ecran est coupe en deux
var CLASSEMENT_LONG = 8;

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
  var avancement = competition.format == 'ligue'
    ? groupe.nbJourneesTerminees() + '/' + groupe.journees.length
    : nbTermines + '/' + groupes.length;

  // les onglets prennent la place du titre dans l'en-tete
  var onglets = plusieurs ? `<nav class="onglets" aria-label="Groupes">
    ${groupes.map((g, i) => `<button data-action="allerAuGroupe" data-groupe="${i}"
      class="${i == index ? 'actif' : ''} ${g.termine() ? 'fini' : ''}">${LETTRES[i]}</button>`).join('')}
  </nav>` : '';

  return `${vueEntete(competition.nom, onglets + vueAccesButeurs(etat))}

  <div class="contenu ${groupe.classement.length > CLASSEMENT_LONG ? 'partage' : ''}">
    <div class="volet">
    ${vueChampion(competition, champion)}
    ${vueClassement(competition, groupe.classement)}
    ${competition.format == 'ligue' ? `<p class="legende">
      <span class="qualifie">Huitièmes de finale</span>
      <span class="barragiste">Barrages</span>
    </p>` : ''}
    </div>
    <div class="volet">
    ${groupe.journees.map((journee, j) => `<div class="journee">
      <h2 class="journee-name">Journée ${j+1}</h2>
      ${journee.map((match, m) => vueMatch(match, `data-action="jouerMatch" data-journee="${j}" data-match="${m}"`,
        equipe => classeMatch(match, equipe), () => false)).join('')}
    </div>`).join('')}
    </div>
  </div>

  <footer class="actions">
    ${plusieurs ? `<button data-action="simulerGroupe"${si(groupe.termine(), 'disabled')}>Simuler ${LETTRES[index]}</button>` : ''}
    ${competition.format == 'ligue' ? `<button data-action="simulerJournee"${si(termines, 'disabled')}>Simuler ${termines ? '' : 'J' + (groupe.prochaineJournee() + 1)}</button>` : ''}
    <button data-action="simulerTout"${si(termines, 'disabled')}>Tout simuler</button>
    ${aPhaseFinale(competition) ? `<button data-action="goToTableauFinal" class="principal"${si(!termines, 'disabled')}>Phase finale ${termines ? '' : `<small>${avancement}</small>`}</button>` : ''}
  </footer>`;
}

// Phase finale

function nomDuTour(coupe, round) {
  if (coupe.exempts && round == coupe.rounds[0]) {
    return 'Barrages';
  }
  return {64: '64es de finale', 32: '32es de finale', 16: 'Seizièmes de finale', 8: 'Huitièmes de finale', 4: 'Quarts de finale', 2: 'Demi-finales', 1: 'Finale'}[round.length];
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

  return `${vueEntete(etat.groupes ? 'Phase finale' : etat.competition.nom, vueAccesButeurs(etat))}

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
