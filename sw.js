// Guarda la app y la legislación en el móvil para que funcione sin conexión.
// Al cambiar cualquier archivo, sube la versión para que los móviles descarguen la nueva.
// Tus favoritos, subrayados, anotaciones y progreso se guardan en el navegador (localStorage), no en esta caché:
// cambiar de versión no los borra.
const VERSION = 'mileg-v10';
const CX = ['CE', 'L39', 'LGT', 'RGAT', 'RGR', 'IVA', 'IRPF', 'LC', 'index'].map(n => './cx/' + n + '.json');
const FILES = ['./', './index.html', './manifest.webmanifest',
  './lex-data.json', './lex-comp.json', './hl-data.json', './hl-comp.json', './doce.json', './tests.json',
  ...CX, './img/irpf-95ter-3b.png',
  './icons/icon-192.png', './icons/icon-512.png', './icons/maskable-512.png', './icons/apple-touch-icon.png'];

self.addEventListener('install', e => {
  // cache: 'reload' evita guardar copias antiguas que el navegador tuviera en su caché HTTP
  e.waitUntil(caches.open(VERSION).then(c => c.addAll(FILES.map(u => new Request(u, { cache: 'reload' })))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k !== VERSION && k !== VERSION + '-fonts').map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  // tipografía de Google: se usa la guardada y se actualiza en segundo plano
  if (url.hostname.endsWith('googleapis.com') || url.hostname.endsWith('gstatic.com')) {
    e.respondWith(caches.open(VERSION + '-fonts').then(async c => {
      const hit = await c.match(req);
      const net = fetch(req).then(r => { if (r.ok || r.type === 'opaque') c.put(req, r.clone()); return r; }).catch(() => hit);
      return hit || net;
    }));
    return;
  }
  if (url.origin !== location.origin) return;
  // archivos propios: primero la copia guardada (funciona sin conexión); lo que falte se descarga y se guarda
  e.respondWith(caches.match(req, { ignoreSearch: true }).then(hit => hit || fetch(req).then(r => {
    if (r.ok) { const copy = r.clone(); caches.open(VERSION).then(c => c.put(req, copy)); }
    return r;
  })));
});
