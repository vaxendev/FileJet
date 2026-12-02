const CACHE = 'filejet-offline-shell-v6'
const ASSETS = [
    '/offline-notes.html',
    '/filejet-offline/store.js',
    '/filejet-offline/editor.js',
    '/filejet-offline/style.css',
    '/filejet-offline/i18n.js',
    '/filejet-offline/locales/en.json',
    '/filejet-offline/locales/tr.json',
    '/filejet-offline/locales/de.json'
]
self.addEventListener('install', event => {
    return event.waitUntil(
        caches
            .open(CACHE)
            .then(cache => {
                return cache.addAll(ASSETS)
            })
            .then(() => {
                return self.skipWaiting()
            })
    )
})
self.addEventListener('activate', event => {
    return event.waitUntil(
        caches
            .keys()
            .then(keys => {
                return Promise.all(
                    keys
                        .filter(key => {
                            return key.startsWith('filejet-offline-shell-') && key !== CACHE
                        })
                        .map(key => {
                            return caches.delete(key)
                        })
                )
            })
            .then(() => {
                return self.clients.claim()
            })
    )
})
self.addEventListener('fetch', event => {
    const url = new URL(event.request.url)
    if (url.origin !== self.location.origin || event.request.method !== 'GET') {
        return
    }
    // Cache only public editor assets, never authenticated HTML, APIs or files.
    if (ASSETS.includes(url.pathname)) {
        event.respondWith(
            caches.match(url.pathname).then(cached => {
                return cached || fetch(event.request)
            })
        )
    } else if (event.request.mode === 'navigate' && /^\/notes(?:\/[^/]+)?\/?$/.test(url.pathname)) {
        event.respondWith(
            fetch(event.request).catch(() => {
                return caches.match('/offline-notes.html')
            })
        )
    }
})
