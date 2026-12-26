// Eco: service worker. As páginas e os dados (jogos, chuva, banco) vêm SEMPRE da internet, para mostrar o mais novo.
// Só guarda no celular o que não muda: arquivos com número de versão (?v=), logotipos, escudos e a biblioteca
// do banco. Assim, a partir da 2ª visita, o site abre mais rápido. Trocar NOME apaga a cópia antiga.
const NOME = 'eco-arquivos-1';

self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (e) => e.waitUntil(
  caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== NOME).map((k) => caches.delete(k)))).then(() => self.clients.claim())));

function guardavel(u) {
  if (u.origin === self.location.origin) return u.searchParams.has('v') || u.pathname.startsWith('/marca/') || u.pathname.startsWith('/escudos/');
  return u.hostname === 'cdn.jsdelivr.net' && u.pathname.includes('supabase-js');
}

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  let u; try { u = new URL(req.url); } catch (x) { return; }
  if (!guardavel(u)) return;   // todo o resto: direto da internet, como antes
  e.respondWith(caches.open(NOME).then(async (c) => {
    const guardado = await c.match(req);
    const buscar = () => fetch(req).then((r) => { if (r && (r.ok || r.type === 'opaque')) c.put(req, r.clone()); return r; }).catch(() => guardado);
    if (!guardado) return buscar();
    // com número de versão, a cópia nunca fica velha; o resto (logos, escudos, biblioteca) é atualizado por trás
    if (!u.searchParams.has('v')) e.waitUntil(buscar());
    return guardado;
  }));
});

// ---------- aviso de resultado (só para quem ligou) ----------
self.addEventListener('push', (e) => {
  let d = {}; try { d = e.data.json(); } catch (x) {}
  const n = Number(d.n) || 1;
  e.waitUntil(Promise.all([
    self.registration.showNotification(d.t || 'Eco', { body: d.b || '', icon: '/marca/app-192.png?v=3', badge: '/marca/app-192.png?v=3', tag: 'eco-resultado', data: { u: d.u || '/' } }),
    self.navigator.setAppBadge ? self.navigator.setAppBadge(n).catch(() => {}) : null]));
});
self.addEventListener('notificationclick', (e) => {
  e.notification.close();
  const alvo = new URL((e.notification.data && e.notification.data.u) || '/', self.location.origin);
  if (alvo.origin !== self.location.origin) return;   // o aviso só abre o próprio Eco
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((js) => {
    const j = js.find((c) => new URL(c.url).origin === alvo.origin);
    return j ? j.navigate(alvo.href).then((c) => (c || j).focus()).catch(() => self.clients.openWindow(alvo.href)) : self.clients.openWindow(alvo.href);
  }));
});
