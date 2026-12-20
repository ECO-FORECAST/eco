// Eco: service worker mínimo. Não guarda nada em cache (o site sempre mostra a versão mais nova);
// só existe para o celular oferecer "Instalar o app".
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', () => {});
