/* Cache untuk mode offline. Naikkan VERSION setiap kali file diubah. */
const VERSION = 'fintrack-2.2.0';
const FILES = [
  './',
  'index.html',
  'manifest.webmanifest',
  'assets/AtkinsonHyperlegible-Bold.ttf',
  'assets/AtkinsonHyperlegible-Regular.ttf',
  'assets/Lato-Black.ttf',
  'assets/Lato-Bold.ttf',
  'assets/Lato-Regular.ttf',
  'assets/Poppins-Bold.ttf',
  'assets/Poppins-ExtraBold.ttf',
  'assets/Poppins-Medium.ttf',
  'assets/Poppins-Regular.ttf',
  'assets/Poppins-SemiBold.ttf',
  'assets/apple-touch-icon.png',
  'assets/icon-192.png',
  'assets/icon-512.png',
  'assets/logo.svg',
  'assets/maskable-512.png',
  'css/style.css',
  'js/app.js',
  'js/core.js',
  'js/jspdf.plugin.autotable.min.js',
  'js/jspdf.umd.min.js',
  'js/pages.js',
];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(VERSION).then((c) => c.addAll(FILES)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys()
    .then((keys) => Promise.all(keys.filter((k) => k.startsWith('fintrack-') && k !== VERSION).map((k) => caches.delete(k))))
    .then(() => self.clients.claim()));
});
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET') return;
  e.respondWith(caches.match(e.request, { ignoreSearch: true }).then((hit) => hit || fetch(e.request)));
});
