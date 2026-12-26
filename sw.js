// Abre o Direto ao Plantão sem internet. Guarda só a página do app; login e registros passam direto e
// nunca ficam aqui.
const CX = 'direto-ao-plantao';
self.addEventListener('install', e => { self.skipWaiting(); e.waitUntil(caches.open(CX).then(c =>
c.add('./')).catch(() => {})); });
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
// Com rede, a página nova. Sem rede, ou se ela demorar mais de 3 segundos, a última guardada
self.addEventListener('fetch', e => { const u = new URL(e.request.url); if (e.request.mode !== 'navigate'
|| u.pathname.replace(/index\.html$/, '') !== new URL('./', self.registration.scope).pathname) return;
  const rede = fetch(e.request); e.waitUntil(rede.then(r => { if (!r.ok || r.redirected) return; const c
= r.clone(); return caches.open(CX).then(x => x.put('./', c)); }).catch(() => {}));
  e.respondWith((async () => { const g = await caches.match('./'); if (!g) return rede; return
Promise.race([rede.then(r => r.status >= 500 ? g : r, () => g), new Promise(ok => setTimeout(() => ok(g),
3000))]); })()); });
