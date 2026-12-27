// 펠릿타이저 주파수 분석기 v2 서비스워커 — 네트워크 우선(network-first)
// 파일을 수정해 다시 올릴 때는 CACHE_NAME의 버전 숫자를 올려주세요.
const CACHE_NAME = 'pelletizer-analyzer-v2-10';
const ASSETS = [
  './',
  './index.html',
  './manifest.json',
  './icon-192.png',
  './icon-512.png'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then((cache) => cache.addAll(ASSETS))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(
        // v2 캐시만 정리한다. 기존 pwa/ 의 캐시는 건드리지 않는다.
        keys.filter((k) => k !== CACHE_NAME && k.indexOf('pelletizer-analyzer-v2') === 0)
            .map((k) => caches.delete(k))
      ))
      .then(() => self.clients.claim())
  );
});

// 네트워크 우선: 온라인이면 최신 파일을 먼저 받아 화면에 주고 캐시를 갱신,
// 오프라인이면 캐시를 반환한다.
self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;
  const url = new URL(event.request.url);
  if (url.origin !== self.location.origin) return;
  event.respondWith(
    fetch(event.request).then((response) => {
      if (response && response.status === 200 && response.type === 'basic') {
        const copy = response.clone();
        caches.open(CACHE_NAME).then((cache) => cache.put(event.request, copy)).catch(() => {});
      }
      return response;
    }).catch(() => {
      return caches.match(event.request, { ignoreSearch: true })
        .then((hit) => hit || caches.match('./index.html'))
        .then((hit) => hit || new Response('오프라인 상태이며 캐시된 사본이 없습니다.', {
          status: 503, headers: { 'Content-Type': 'text/plain; charset=utf-8' }
        }));
    })
  );
});
