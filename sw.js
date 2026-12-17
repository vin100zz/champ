'use strict';

// Service worker : le site fonctionne hors ligne.
//
// Strategie : chaque fichier est servi tout de suite depuis le cache, puis mis a jour
// en arriere-plan quand le reseau est la. Une modification du site s'affiche donc
// au lancement suivant, sans rien changer ici.
// Seul cas ou toucher ce fichier : ajout d'un fichier au site -> l'ajouter a FICHIERS
// et passer CACHE a la version suivante.

const CACHE = 'champ-v3';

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
  'js/competitions.js',
  'js/joueurs.js',
  'js/buteurs.js',
  'js/controllers.js',
  'lib/angular.min.js',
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
  event.waitUntil(
    caches.keys()
      .then(cles => Promise.all(cles.filter(cle => cle !== CACHE).map(cle => caches.delete(cle))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', event => {
  const requete = event.request;
  if (requete.method !== 'GET' || new URL(requete.url).origin !== location.origin) {
    return;
  }

  event.respondWith(caches.open(CACHE).then(async cache => {
    const enCache = await cache.match(requete, {ignoreSearch: true});

    const depuisReseau = fetch(requete.url, {cache: 'no-cache'})
      .then(reponse => {
        if (reponse.ok) {
          cache.put(requete, reponse.clone());
        }
        return reponse;
      })
      .catch(() => null);

    if (enCache) {
      event.waitUntil(depuisReseau);
      return enCache;
    }

    const reponse = await depuisReseau;
    if (reponse) {
      return reponse;
    }
    // hors ligne et absent du cache : pour une page, on sert l'appli
    if (requete.mode === 'navigate') {
      return cache.match('./');
    }
    return Response.error();
  }));
});
