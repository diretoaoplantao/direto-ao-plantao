// Abre o Direto ao Plantão sem internet. Guarda só a página do app: login e
// registros passam direto e nunca ficam aqui.
// PUBLIQUE ENVIANDO O ARQUIVO, sem copiar e colar o texto. Uma quebra de linha
// depois de "return" já derrubou o app; por isso as linhas daqui são curtas.
const RAIZ = 'direto-ao-plantao';
const VERSAO = 'f0d0d9c46b'; // o montar.py troca a cada publicação
const CX = RAIZ + '-' + VERSAO;
const PASTA = new URL('./', self.location).pathname;

const guarda = async r => {
  const c = await caches.open(CX);
  await c.put('./', r);
};
const guardada = async () => {
  const c = await caches.open(CX);
  return c.match('./');
};
// no-cache: confere com o site, sem aceitar a cópia de 10 min do navegador
const busca = () => fetch('./', { cache: 'no-cache' });

self.addEventListener('install', e => {
  self.skipWaiting();
  // Se a página não vier agora, assume assim mesmo: trocar um sw.js com
  // defeito importa mais, e a próxima abertura com rede guarda a página
  const p = busca().then(r => r.ok && !r.redirected && guarda(r));
  e.waitUntil(p.catch(() => {}));
});

self.addEventListener('activate', e => e.waitUntil(assume()));
async function assume() {
  await self.clients.claim();
  const todos = await caches.keys();
  const velhos = todos.filter(k => k.startsWith(RAIZ) && k !== CX);
  for (const k of velhos) {
    // Só herda a página antiga se a nova não pôde ser guardada
    if (!await guardada()) {
      const r = await (await caches.open(k)).match('./');
      if (r) await guarda(r);
    }
    await caches.delete(k);
  }
  if (!velhos.length) return; // primeira instalação: não há o que avisar
  const abertas = await self.clients.matchAll({ type: 'window' });
  abertas.forEach(j => j.postMessage({ versao: VERSAO }));
}

self.addEventListener('fetch', e => {
  if (e.request.mode !== 'navigate') return;
  const cam = new URL(e.request.url).pathname;
  if (cam.replace(/index\.html$/, '') !== PASTA) return;
  e.respondWith(abre(e));
});
// Rede primeiro. A página guardada só responde se a rede falhar ou se o site
// devolver erro. Sem página guardada, vale o que a rede disser
async function abre(e) {
  const op = { cache: 'no-cache', redirect: 'manual' };
  const r = await fetch(e.request.url, op).catch(() => null);
  if (r && r.ok) e.waitUntil(guarda(r.clone()).catch(() => {}));
  if (r && (r.ok || r.type === 'opaqueredirect')) return r;
  const g = await guardada().catch(() => null);
  return g || r || fetch(e.request);
}
