const CACHE_NAME = 'school-secretary-v2'
const SHELL_ASSETS = ['/manifest.webmanifest', '/logo-4.png']

self.addEventListener('install', (event) => {
    event.waitUntil(
        caches
            .open(CACHE_NAME)
            .then((cache) => cache.addAll(SHELL_ASSETS))
            .catch(() => {}),
    )
    self.skipWaiting()
})

self.addEventListener('activate', (event) => {
    event.waitUntil(
        caches
            .keys()
            .then((keys) =>
                Promise.all(
                    keys
                        .filter((key) => key !== CACHE_NAME)
                        .map((key) => caches.delete(key)),
                ),
            ),
    )
    self.clients.claim()
})

self.addEventListener('fetch', (event) => {
    if (event.request.method !== 'GET') return
    if (event.request.mode === 'navigate') return

    const url = new URL(event.request.url)
    if (url.origin !== self.location.origin) return
    if (url.pathname.startsWith('/api/') || url.pathname.startsWith('/auth/')) {
        return
    }

    const isStaticAsset =
        SHELL_ASSETS.includes(url.pathname) ||
        url.pathname.startsWith('/_next/static/') ||
        ['style', 'script', 'image', 'font'].includes(event.request.destination)

    if (!isStaticAsset) return

    event.respondWith(
        fetch(event.request)
            .then((response) => {
                if (
                    response &&
                    response.status === 200 &&
                    response.type === 'basic'
                ) {
                    const clone = response.clone()
                    caches
                        .open(CACHE_NAME)
                        .then((cache) => cache.put(event.request, clone))
                }
                return response
            })
            .catch(() => caches.match(event.request)),
    )
})
