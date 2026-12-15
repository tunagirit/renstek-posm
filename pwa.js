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
