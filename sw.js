'use strict';

// Service worker : le site fonctionne hors ligne et affiche toujours la derniere version.
//
// Strategie : chaque fichier est demande au reseau (le navigateur verifie seulement s'il a
// change) et sa copie est rafraichie. La copie ne sert que hors connexion, ou si le reseau
// tarde plus de PATIENCE. Une modification du site s'affiche donc des l'ouverture suivante,
// et au retour dans l'appli restee ouverte (voir index.html), sans rien changer ici.
// Seul cas ou toucher ce fichier : ajout d'un fichier au site -> l'ajouter a FICHIERS,
// pour qu'il soit disponible hors ligne des la premiere visite.

const CACHE = 'champ';
const PATIENCE = 4000; // ms d'attente du reseau avant de servir la copie

const FICHIERS = [
  './',
  'index.html',
  'manifest.json',
  'css/app.css',
  'img/favicon.png',
  'img/icone-192.png',
  'img/icone-512.png',
  'img/worldcup.png',
  'img/euro.png',
  'img/c1.png',
  'img/ligue1.png',
  'js/score.js',
  'js/tournoi.js',
  'js/equipes.js',
  'js/generateur.js',
  'js/joueurs.js',
  'js/buteurs.js',
  'js/sauvegarde.js',
  'js/vues.js',
  'js/app.js',
  'lib/freakflags.css',
  'lib/flagSprite60.png'
];

self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(CACHE)
      .then(cache => cache.addAll(FICHIERS.map(f => new Request(f, {cache: 'reload'}))))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', event => {
  // Le domaine vin100zz.github.io est partage avec d'autres applis : on n'efface que
  // les anciennes copies de celle-ci (champ-v1, champ-v2...).
  event.waitUntil(
    caches.keys()
      .then(cles => Promise.all(cles.filter(cle => /^champ-v\d+$/.test(cle)).map(cle => caches.delete(cle))))
      .then(() => self.clients.claim())
  );
});

// adresse de la copie d'une requete : sans parametres, la racine pour une page du site
function cleDe(requete) {
  const url = new URL(requete.url);
  url.search = '';
  url.hash = '';
  return requete.mode === 'navigate' ? new URL('./', self.registration.scope).href : url.href;
}

// Copie de la reponse marquee "a reverifier" : sinon, apres un rechargement, le navigateur
// peut reprendre pendant dix minutes (en-tete de GitHub Pages) un script encore en memoire,
// sans repasser par ici, et melanger ancienne et nouvelle version.
function aReverifier(reponse) {
  const entetes = new Headers(reponse.headers);
  entetes.set('Cache-Control', 'no-cache');
  return new Response(reponse.body, {status: reponse.status, statusText: reponse.statusText, headers: entetes});
}

self.addEventListener('fetch', event => {
  const requete = event.request;
  if (requete.method !== 'GET' || new URL(requete.url).origin !== location.origin) {
    return;
  }
  const cle = cleDe(requete);
  let copie = null;
  const depuisReseau = fetch(cle, {cache: 'no-cache'}).then(reponse => {
    if (reponse.ok) {
      copie = reponse.clone();
    }
    return reponse;
  });
  event.waitUntil(depuisReseau
    .then(() => copie && caches.open(CACHE).then(cache => cache.put(cle, copie)))
    .catch(() => {}));

  event.respondWith((async () => {
    const delai = new Promise(resolve => setTimeout(resolve, PATIENCE));
    try {
      const reponse = await Promise.race([depuisReseau, delai]);
      if (reponse && reponse.ok) {
        return aReverifier(reponse);
      }
    } catch (e) {
      // hors ligne : on sert la copie
    }
    const enCache = await caches.match(cle, {cacheName: CACHE});
    return enCache ? aReverifier(enCache) : depuisReseau;
  })());
});

// La page le demande a chaque retour au premier plan : si le site a ete republie,
// les copies sont mises a jour et la page est prevenue ('nouvelle-version').
self.addEventListener('message', event => {
  if (event.data !== 'verifier') {
    return;
  }
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    let change = false;
    for (const fichier of FICHIERS) {
      if (!/(\/|\.html|\.js|\.css|\.json)$/.test(fichier)) {
        continue;
      }
      const cle = new URL(fichier, self.registration.scope).href;
      const reponse = await fetch(cle, {cache: 'no-cache'}).catch(() => null);
      if (!reponse || !reponse.ok) {
        return; // hors ligne : on verifiera la prochaine fois
      }
      const ancienne = await cache.match(cle);
      if (!ancienne || await ancienne.text() !== await reponse.clone().text()) {
        change = true;
      }
      await cache.put(cle, reponse);
    }
    if (change && event.source) {
      event.source.postMessage('nouvelle-version');
    }
  })());
});
