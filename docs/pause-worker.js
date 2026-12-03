const cacheName = '1respiro-pause-v4';
const scope = self.registration.scope;
const home = new URL('./', scope).href;
const files = [
    './', 'pause.js', 'pause-background.js', 'pause.webmanifest', 'pause-192.png', 'pause-512.png',
    'app.css', 'unRespiro.styles.css', 'lib/bootstrap/dist/css/bootstrap.min.css',
    'media/breathing-guide.jpg', 'media/breathing-guide-audio.mp4'
].map(file => new URL(file, scope).href);

self.addEventListener('install', event => {
    event.waitUntil((async () => {
        const cache = await caches.open(cacheName);
        await cache.addAll(files.map(url => new Request(url, { cache: 'reload' })));
    })());
});

self.addEventListener('activate', event => {
    event.waitUntil((async () => {
        const names = await caches.keys();
        await Promise.all(names.filter(name => name.startsWith('1respiro-pause-') && name !== cacheName)
            .map(name => caches.delete(name)));
        await self.clients.claim();
    })());
});

self.addEventListener('fetch', event => {
    const request = event.request;
    if (request.method !== 'GET') return;
    const url = new URL(request.url);
    const isHome = request.mode === 'navigate' && url.origin + url.pathname === home;
    if (!isHome && !files.includes(url.href)) return;
    const key = isHome ? home : url.href;
    event.respondWith((async () => {
        const cache = await caches.open(cacheName);
        const saved = await cache.match(key);
        // Los navegadores solicitan por rangos los videos, también sin conexión.
        if (saved && request.headers.has('range') && url.pathname.endsWith('.mp4')) {
            const bytes = await saved.arrayBuffer();
            const range = /^bytes=(\d*)-(\d*)$/.exec(request.headers.get('range'));
            if (range) {
                const start = range[1] ? Number(range[1]) : Math.max(0, bytes.byteLength - Number(range[2]));
                const end = range[1] && range[2] ? Math.min(Number(range[2]), bytes.byteLength - 1) : bytes.byteLength - 1;
                if (start > end || start >= bytes.byteLength) {
                    return new Response(null, { status: 416, headers: { 'Content-Range': `bytes */${bytes.byteLength}` } });
                }
                return new Response(bytes.slice(start, end + 1), {
                    status: 206,
                    headers: { 'Content-Type': 'video/mp4', 'Content-Range': `bytes ${start}-${end}/${bytes.byteLength}`, 'Content-Length': String(end - start + 1), 'Accept-Ranges': 'bytes' }
                });
            }
        }
        if (saved && !self.navigator.onLine) return saved;

        // En una conexión lenta abrimos la copia local sin demorar la guía.
        const controller = new AbortController();
        const timeout = saved ? setTimeout(() => controller.abort(), 1200) : null;
        try {
            const response = await fetch(request, { signal: controller.signal, cache: 'no-cache' });
            if (!response.ok) return saved || response;
            await cache.put(key, response.clone());
            return response;
        } catch (error) {
            if (saved) return saved;
            throw error;
        } finally {
            clearTimeout(timeout);
        }
    })());
});
