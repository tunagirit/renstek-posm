/* Renstek POSM — uygulama olarak yükleme (PWA) ve güncelleme bildirimi
   Kurulabildiğinde <html data-pwa="can"> olur; iPhone/iPad'de "ios", yüklü açıldığında "installed".
   data-pwa-install özniteliği taşıyan düğmeler (yalnızca onlar) yükleme penceresini açar.
   Masaüstü/Android uygulamasının içinde (window.RENSTEK_SHELL) <html data-pwa="shell"> olur:
   yükleme düğmeleri gizlenir, data-shell-settings düğmeleri sunucu ayarlarını açar.
   Güncelleme: Renstek Server'dan açıldığında sunucu güncellenmişse "Yeni sürüm · Yenile" bildirimi çıkar
   (tarayıcı, ana ekran uygulaması, iPhone/iPad dahil her cihazda); masaüstü/Android uygulamasında
   sunucuda daha yeni kurulum dosyası varsa "Güncelle" ile uygulamanın kendisi güncellenir. */
(function () {
  var APP = 'posm';
  var root = document.documentElement, deferred = null;
  var standalone = function () { return matchMedia('(display-mode: standalone)').matches || navigator.standalone === true; };
  var ios = /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  var set = function (s) { if (s) root.dataset.pwa = s; else delete root.dataset.pwa; };
  var shell = window.RENSTEK_SHELL;

  // ---------- güncelleme bildirimi ----------
  var newer = function (a, b) { a = String(a).split('.').map(Number); b = String(b).split('.').map(Number); for (var i = 0; i < 3; i++) { if ((a[i] || 0) !== (b[i] || 0)) return (a[i] || 0) > (b[i] || 0); } return false; };
  var clean = function (v) { return String(v).replace(/[^0-9.]/g, ''); };
  var mine = null, toast = null, dismissed = {};
  var pageVersion = function () {
    if (mine) return mine;
    for (var i = 0; i < document.scripts.length; i++) { var m = /const VERSION = '([0-9.]+)'/.exec(document.scripts[i].text); if (m) return (mine = m[1]); }
    return null;
  };
  var show = function (id, text, label, act) {
    if (dismissed[id] || (toast && toast.dataset.id === id)) return;
    if (toast) toast.remove();
    var d = toast = document.createElement('div');
    d.dataset.id = id;
    d.setAttribute('role', 'status');
    d.style.cssText = 'position:fixed;left:50%;top:max(12px,env(safe-area-inset-top));transform:translateX(-50%);z-index:9999;display:flex;align-items:center;gap:10px;padding:8px 8px 8px 14px;border-radius:12px;background:#111827;color:#fff;font:600 14px/1.3 Inter,system-ui,sans-serif;box-shadow:0 10px 30px rgba(0,0,0,.25);white-space:nowrap;max-width:calc(100% - 24px)';
    d.innerHTML = '<span style="overflow:hidden;text-overflow:ellipsis">' + text + '</span>' +
      '<button type="button" data-u style="border:0;border-radius:8px;background:#F26B1F;color:#fff;font:inherit;padding:7px 12px;cursor:pointer">' + label + '</button>' +
      '<button type="button" data-x aria-label="Kapat" style="border:0;background:none;color:#9ca3af;font:inherit;font-size:18px;padding:4px 6px;cursor:pointer">×</button>';
    d.querySelector('[data-u]').onclick = act;
    d.querySelector('[data-x]').onclick = function () { dismissed[id] = 1; d.remove(); toast = null; };
    document.body.appendChild(d);
  };
  var json = function (u) { return fetch(u, { cache: 'no-store' }).then(function (r) { return r.ok ? r.json() : null; }); };
  var last = 0, check = function () {
    if (!/^https?:$/.test(location.protocol) || document.hidden || Date.now() - last < 60000) return;
    last = Date.now();
    // 1) masaüstü/Android uygulamasının yeni kurulumu (uygulamanın kendisi güncellenir)
    var native = shell && shell.update && /^(android|windows|macos|linux|linux-deb)$/.test(shell.platform)
      ? json('/api/apps').then(function (list) {
          var best = null;
          (list || []).forEach(function (x) { if (x.app === APP && x.platform === shell.platform && newer(x.version, best ? best.version : shell.version)) best = x; });
          if (best) { show('n' + best.version, 'Yeni sürüm v' + clean(best.version) + ' hazır', 'Güncelle', function () { shell.update(); }); return true; }
        }).catch(function () {})
      : Promise.resolve();
    // 2) sunucudaki sayfa güncellendiyse yenile (tarayıcı, ana ekran uygulaması, iPhone/iPad)
    native.then(function (done) {
      if (done) return;
      return json('/api/version').then(function (v) {
        var cur = pageVersion(), srv = v && v.apps && v.apps[APP];
        if (cur && srv && newer(srv, cur)) show('w' + srv, 'Yeni sürüm v' + clean(srv) + ' yüklendi', 'Yenile', function () { location.reload(); });
      });
    }).catch(function () {});
  };
  addEventListener('load', function () { setTimeout(check, 3000); });
  setInterval(check, 15 * 60 * 1000);
  document.addEventListener('visibilitychange', function () { if (!document.hidden) check(); });
  addEventListener('online', check);

  if (shell) {
    set('shell');
    document.addEventListener('click', function (e) {
      if (!(e.target.closest && e.target.closest('[data-shell-settings]'))) return;
      e.preventDefault(); e.stopPropagation(); shell.settings();
    }, true);
    return;
  }
  set(standalone() ? 'installed' : ios ? 'ios' : '');
  addEventListener('beforeinstallprompt', function (e) { e.preventDefault(); deferred = e; set('can'); });
  addEventListener('appinstalled', function () { deferred = null; set('installed'); });
  document.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('[data-pwa-install]'); if (!b) return;
    e.preventDefault(); e.stopPropagation();
    if (deferred) {
      var d = deferred; deferred = null; d.prompt();
      d.userChoice.then(function (c) { set(c.outcome === 'accepted' ? 'installed' : ''); });
    } else if (ios) {
      alert('Renstek POSM uygulamasını ana ekrana eklemek için:\n\n1. Safari\'de alttaki Paylaş düğmesine dokunun\n2. "Ana Ekrana Ekle"yi seçin');
    }
  }, true);
  if ('serviceWorker' in navigator && /^https?:$/.test(location.protocol) && window.isSecureContext)
    addEventListener('load', function () { navigator.serviceWorker.register('sw.js').catch(function () {}); });
})();
