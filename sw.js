// ═══ RoofScan UK Service Worker — Offline + Push ═══
const CACHE_NAME = 'roofscan-v8'; // v8 (4 Dec 2026): phone notifications. Bumped so old caches are deleted
const APP_SHELL = [
  'hub.html',
  'owner.html',
  'reports.html',
  'airtable-api.js',
  'push-notify.js',
  'manifest.json',
  'icons/icon-192.png',
  'icons/icon-512.png'
];

// Install — cache the app shell
self.addEventListener('install', function(e) {
  self.skipWaiting();
  e.waitUntil(
    caches.open(CACHE_NAME).then(function(cache) {
      return cache.addAll(APP_SHELL).catch(function(err) {
        console.log('Cache addAll failed (some files may not exist yet):', err);
      });
    })
  );
});

// Activate — clean up old caches
self.addEventListener('activate', function(e) {
  e.waitUntil(
    caches.keys().then(function(names) {
      return Promise.all(
        names.filter(function(n) { return n !== CACHE_NAME; })
             .map(function(n) { return caches.delete(n); })
      );
    })
  );
  self.clients.claim();
});

// Fetch — only same-site pages and files are cached. Calls to the API Worker (roofscan-api...workers.dev)
// carry a login token and return one person's private data, so the service worker never touches them:
// caching them let the next person to log in on the same browser be shown the previous person's data.
self.addEventListener('fetch', function(e) {
  var url = e.request.url;
  if (e.request.method !== 'GET' || new URL(url).origin !== self.location.origin) {
    if (url.indexOf('api.airtable.com') === -1) return; // let the browser handle it normally
  }

  // Airtable API — network first, fall back to cached JSON response if offline
  if (url.indexOf('api.airtable.com') !== -1) {
    e.respondWith(
      fetch(e.request)
        .then(function(res) {
          var resClone = res.clone();
          caches.open(CACHE_NAME).then(function(cache) {
            cache.put(e.request, resClone);
          });
          return res;
        })
        .catch(function() {
          return caches.match(e.request).then(function(cached) {
            return cached || new Response(JSON.stringify({records: [], offline: true}), {
              headers: {'Content-Type': 'application/json'}
            });
          });
        })
    );
    return;
  }

  // Site pages and files — network first (so updates always show), saved copy only when offline
  if (e.request.method === 'GET') {
    e.respondWith(
      fetch(e.request).then(function(res) {
        if (res && res.ok) {
          var resClone = res.clone();
          caches.open(CACHE_NAME).then(function(cache) {
            cache.put(e.request, resClone);
          });
        }
        return res;
      }).catch(function() {
        return caches.match(e.request).then(function(cached) {
          if (cached) return cached;
          // Offline and not cached — return a basic offline message for HTML requests
          if (e.request.headers.get('accept') && e.request.headers.get('accept').indexOf('text/html') !== -1) {
            return new Response(
              '<html><body style="font-family:sans-serif;text-align:center;padding:60px 20px;background:#F8F6F0;color:#1C2B4A;"><h2>You\'re offline</h2><p>This page hasn\'t been loaded before, so it can\'t be shown without a connection.</p></body></html>',
              {headers: {'Content-Type': 'text/html'}}
            );
          }
        });
      })
    );
  }
});

// ─── PUSH NOTIFICATIONS ─────────────────────────────────────────
// 4 Dec 2026: messages come from the API Worker (Web Push). Every push must show a notification (iPhone switches
// notifications off for sites that receive one without showing it), so a broken message still shows a plain one.
// The page opened on tap is only ever one of our own pages (a path starting with a single /).
function rsSafePath(u, fallback) {
  return (typeof u === 'string' && /^\/(?!\/)[A-Za-z0-9_\-./?=&#%]*$/.test(u)) ? u : fallback;
}
self.addEventListener('push', function(e) {
  var data = {};
  try { data = e.data ? e.data.json() : {}; } catch(err) { try { data = { body: e.data ? e.data.text() : '' }; } catch(x) { data = {}; } }
  if (!data || typeof data !== 'object') data = {};
  var title = String(data.title || 'RoofScan UK').slice(0, 80);
  var options = {
    body: String(data.body || 'You have a new update').slice(0, 300),
    icon: 'icons/icon-192.png',
    badge: 'icons/icon-192.png',
    data: { url: rsSafePath(data.url, '/jobs.html') },
    vibrate: [100, 50, 100]
  };
  if (data.tag && typeof data.tag === 'string') { options.tag = data.tag.slice(0, 60); options.renotify = true; }
  e.waitUntil(self.registration.showNotification(title, options));
});

// Tap on a notification: focus an open RoofScan window on that page (or any RoofScan window), otherwise open the page.
self.addEventListener('notificationclick', function(e) {
  e.notification.close();
  var path = rsSafePath(e.notification.data && e.notification.data.url, '/jobs.html');
  var target = new URL(path, self.location.origin).href;
  e.waitUntil(
    clients.matchAll({type: 'window', includeUncontrolled: true}).then(function(clientList) {
      var want = new URL(target).pathname, any = null;
      for (var i = 0; i < clientList.length; i++) {
        var c = clientList[i], p = '';
        try { p = new URL(c.url).pathname; } catch(x) {}
        // Same page already open: focus it, and move it to the job when the notification names one (jobs.html#job-<id>).
        if (p === want && 'focus' in c) {
          if (target.indexOf('#') > 0 && c.url !== target && 'navigate' in c) return c.focus().then(function(w) { return (w || c).navigate(target); }).catch(function() { return c.focus(); });
          return c.focus();
        }
        if (!any && 'focus' in c && c.url.indexOf(self.location.origin) === 0) any = c;
      }
      if (any && 'navigate' in any) return any.focus().then(function(c) { return (c || any).navigate(target); }).catch(function() { return clients.openWindow(target); });
      if (clients.openWindow) return clients.openWindow(target);
    })
  );
});

// ─── BACKGROUND SYNC for offline checklist/status changes ───────
self.addEventListener('sync', function(e) {
  if (e.tag === 'roofscan-sync') {
    e.waitUntil(syncPendingChanges());
  }
});

function syncPendingChanges() {
  // Pending changes are read from IndexedDB by the page itself on reconnect.
  // This event just wakes the app up to process its own queue via postMessage.
  return self.clients.matchAll().then(function(clientList) {
    clientList.forEach(function(client) {
      client.postMessage({type: 'SYNC_PENDING'});
    });
  });
}
