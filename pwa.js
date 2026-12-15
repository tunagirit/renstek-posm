/* Renstek POSM — uygulama olarak yükleme (PWA)
   Kurulabildiğinde <html data-pwa="can"> olur; iPhone/iPad'de "ios", yüklü açıldığında "installed".
   data-pwa-install özniteliği taşıyan düğmeler (yalnızca onlar) yükleme penceresini açar.
   Masaüstü/Android uygulamasının içinde (window.RENSTEK_SHELL) <html data-pwa="shell"> olur:
   yükleme düğmeleri gizlenir, data-shell-settings düğmeleri sunucu ayarlarını açar. */
(function () {
  var root = document.documentElement, deferred = null;
  var standalone = function () { return matchMedia('(display-mode: standalone)').matches || navigator.standalone === true; };
  var ios = /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  var set = function (s) { if (s) root.dataset.pwa = s; else delete root.dataset.pwa; };
  var shell = window.RENSTEK_SHELL;
  if (shell) {
    set('shell');
    document.addEventListener('click', function (e) {
      if (!(e.target.closest && e.target.closest('[data-shell-settings]'))) return;
      e.preventDefault(); e.stopPropagation(); shell.settings();
    }, true);
    // Yeni sürüm bildirimi: sunucuda bu uygulamanın daha yeni kurulum dosyası varsa (açılışta ve yarım saatte bir)
    var newer = function (a, b) { a = a.split('.').map(Number); b = b.split('.').map(Number); for (var i = 0; i < 3; i++) { if ((a[i] || 0) !== (b[i] || 0)) return (a[i] || 0) > (b[i] || 0); } return false; };
    var shown = false, check = function () {
      if (shown || !shell.update || (shell.platform !== 'android' && shell.platform !== 'windows')) return;
      var short = String(shell.app || '').replace(/^renstek-/, '');
      fetch('/api/apps', { cache: 'no-store' }).then(function (r) { return r.ok ? r.json() : []; }).then(function (list) {
        var best = null;
        list.forEach(function (x) { if (x.app === short && x.platform === shell.platform && newer(x.version, best ? best.version : shell.version)) best = x; });
        if (!best || shown) return; shown = true;
        var d = document.createElement('div');
        d.setAttribute('role', 'status');
        d.style.cssText = 'position:fixed;left:50%;top:max(12px,env(safe-area-inset-top));transform:translateX(-50%);z-index:9999;display:flex;align-items:center;gap:10px;padding:8px 8px 8px 14px;border-radius:12px;background:#111827;color:#fff;font:600 14px/1.3 Inter,system-ui,sans-serif;box-shadow:0 10px 30px rgba(0,0,0,.25);white-space:nowrap;max-width:calc(100% - 24px)';
        d.innerHTML = '<span>Yeni sürüm v' + String(best.version).replace(/[^0-9.]/g, '') + ' hazır</span>' +
          '<button type="button" data-u style="border:0;border-radius:8px;background:#F26B1F;color:#fff;font:inherit;padding:7px 12px;cursor:pointer">Güncelle</button>' +
          '<button type="button" data-x aria-label="Kapat" style="border:0;background:none;color:#9ca3af;font:inherit;font-size:18px;padding:4px 6px;cursor:pointer">×</button>';
        d.querySelector('[data-u]').onclick = function () { shell.update(); };
        d.querySelector('[data-x]').onclick = function () { d.remove(); };
        document.body.appendChild(d);
      }).catch(function () {});
    };
    addEventListener('load', function () { setTimeout(check, 3000); });
    setInterval(check, 30 * 60 * 1000);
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
