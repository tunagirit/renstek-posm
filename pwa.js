/* Renstek POSM — uygulama olarak yükleme (PWA), güncelleme bildirimi ve demo sürüm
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

  // ---------- demo sürüm: Renstek Server lisansı yoksa ----------
  // Sınırlar: 30 gün, en fazla 10 oda · 5 masa · 3 personel · 2 cihaz; ekranlarda ve belgelerde DEMO; yedek/dışa aktarma kapalı.
  // Uygulamalar RenstekDemo.ok('rooms', sayı) / RenstekDemo.allow('export') ile sorar.
  var D = (function () {
    var onServer = /^https?:$/.test(location.protocol) && !/(^|\.)github\.io$/i.test(location.hostname);
    var DEF = { licensed: false, limits: { rooms: 10, tables: 5, staff: 3, devices: 2 }, contact: 'Tam sürüm için Renstek ile iletişime geçin.' };
    var st = null;
    try { st = JSON.parse(localStorage.getItem('renstek-license') || 'null'); } catch (e) {}
    var local = function () {   // sunucusuz (GitHub Pages / dosya): bu tarayıcıda başlayan 30 günlük deneme
      var s0 = +localStorage.getItem('renstek-demo-start') || Date.now();
      try { localStorage.setItem('renstek-demo-start', s0); } catch (e) {}
      var left = Math.ceil((s0 + 30 * 864e5 - Date.now()) / 864e5);
      return Object.assign({}, DEF, { local: true, demo: { days: 30, left: Math.max(0, left), expired: left <= 0 } });
    };
    if (!onServer) st = local();
    if (!st || typeof st !== 'object') st = Object.assign({}, DEF, { demo: { days: 30, left: 30, expired: false } });
    var dev = localStorage.getItem('renstek-device');
    if (!dev) { dev = Math.random().toString(36).slice(2, 10) + Date.now().toString(36); try { localStorage.setItem('renstek-device', dev); } catch (e) {} }
    var POSMS = { rooms: 'oda', tables: 'masa', staff: 'personel' };
    var dlg = null, blocked = '', said = {};
    var css = function () {
      if (document.getElementById('rdemo-css')) return;
      var s = document.createElement('style'); s.id = 'rdemo-css';
      s.textContent = '#rdemo-tab{position:fixed;left:0;top:50%;transform:translateY(-50%);z-index:9990;writing-mode:vertical-rl;padding:10px 4px;border-radius:0 7px 7px 0;background:#F26B1F;color:#fff;font:800 10.5px/1 Inter,system-ui,sans-serif;letter-spacing:.14em;cursor:pointer;opacity:.92;border:0;box-shadow:0 2px 8px rgba(0,0,0,.18)}' +
        '#rdemo-bar{position:fixed;left:0;right:0;bottom:0;z-index:9991;padding:7px 12px calc(7px + env(safe-area-inset-bottom));background:#b42318;color:#fff;font:600 13px/1.35 Inter,system-ui,sans-serif;text-align:center;cursor:pointer}' +
        '#rdemo-dlg{position:fixed;inset:0;z-index:10000;display:grid;place-items:center;background:rgba(17,24,39,.55);padding:16px}' +
        '#rdemo-dlg>div{background:#fff;color:#111827;border-radius:16px;max-width:400px;width:100%;padding:22px 20px 18px;font:15px/1.5 Inter,system-ui,sans-serif;box-shadow:0 20px 50px rgba(0,0,0,.3)}' +
        '#rdemo-dlg b.t{display:block;font-size:18px;margin-bottom:6px}#rdemo-dlg .c{margin-top:12px;padding:10px 12px;border-radius:10px;background:#fff4ec;color:#9a3412;font-weight:600}' +
        '#rdemo-dlg button{margin-top:16px;border:0;border-radius:10px;background:#F26B1F;color:#fff;font:600 14px Inter,system-ui,sans-serif;padding:10px 18px;cursor:pointer;float:right}#rdemo-dlg>div::after{content:"";display:block;clear:both}' +
        '@media print{#rdemo-tab,#rdemo-bar,#rdemo-dlg{display:none!important}body::before{content:"DEMO SÜRÜM — geçerli belge değildir";display:block;text-align:center;font:700 13px sans-serif;border:2px dashed #000;padding:4px;margin:0 0 6px}}';
      (document.head || document.documentElement).appendChild(s);
    };
    var esc = function (t) { return String(t).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
    var show = function (title, msg, lock) {
      if (!document.body) return;
      css(); if (dlg) dlg.remove();
      dlg = document.createElement('div'); dlg.id = 'rdemo-dlg'; dlg.setAttribute('role', 'dialog');
      dlg.innerHTML = '<div><b class="t">' + esc(title) + '</b>' + msg + '<div class="c">' + esc(st.contact || DEF.contact) + '</div>' + (lock ? '' : '<button type="button">Tamam</button>') + '</div>';
      if (!lock) { dlg.querySelector('button').onclick = function () { dlg.remove(); dlg = null; }; dlg.onclick = function (e) { if (e.target === dlg) { dlg.remove(); dlg = null; } }; }
      document.body.appendChild(dlg);
    };
    var info = function () {
      var d = st.demo || {};
      show('Demo sürüm', '<div>' + (d.expired ? 'Deneme süresi doldu. Kayıtlarınızı görüntüleyebilirsiniz, yeni kayıt girilemez.' : 'Deneme süresinin bitmesine <b>' + (d.left || 0) + ' gün</b> kaldı.') +
        '</div><div style="margin-top:8px;font-size:13.5px;color:#5b6472">Demo sürümde en fazla ' + st.limits.rooms + ' oda, ' + st.limits.tables + ' masa, ' + st.limits.staff + ' personel ve ' + st.limits.devices + ' cihaz kullanılabilir; belgelerde DEMO yazar, yedek ve dışa aktarma kapalıdır.</div>' +
        (st.id ? '<div style="margin-top:8px;font-size:13px;color:#5b6472">Sunucu kimliği: <b style="font-family:ui-monospace,monospace">' + esc(st.id) + '</b></div>' : ''));
    };
    var paint = function () {
      if (!document.body) return;
      css();
      var tab = document.getElementById('rdemo-tab'), bar = document.getElementById('rdemo-bar');
      if (st.licensed) { if (tab) tab.remove(); if (bar) bar.remove(); if (dlg && !blocked) { dlg.remove(); dlg = null; } root.removeAttribute('data-demo'); return; }
      root.setAttribute('data-demo', st.demo && st.demo.expired ? 'expired' : 'on');
      if (!tab) { tab = document.createElement('button'); tab.id = 'rdemo-tab'; tab.type = 'button'; tab.textContent = 'DEMO'; tab.title = 'Demo sürüm'; tab.onclick = info; document.body.appendChild(tab); }
      if (st.demo && st.demo.expired) {
        if (!bar) { bar = document.createElement('div'); bar.id = 'rdemo-bar'; bar.onclick = info; document.body.appendChild(bar); }
        bar.textContent = 'Demo süresi doldu · kayıtlar görüntülenebilir, yeni kayıt girilemez · ' + (st.contact || DEF.contact);
        if (st.local) show('Demo süresi doldu', '<div>Deneme süresi sona erdi.</div>', true);
        else if (!said.exp) { said.exp = 1; info(); }
      } else if (bar) bar.remove();
    };
    var refresh = function () {
      if (!onServer) return;
      fetch('/api/license/ping', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ device: dev, app: APP }), cache: 'no-store' })
        .then(function (r) { return r.ok ? r.json() : null; }).then(function (j) {
          if (!j) return;
          st = j; try { localStorage.setItem('renstek-license', JSON.stringify(j)); } catch (e) {}
          if (j.allowed === false) { blocked = 'dev'; show('Cihaz sınırı', '<div>Demo sürümde aynı anda en fazla <b>' + j.limits.devices + ' cihaz</b> kullanılabilir. Diğer cihazlardan birini kapatınca bu cihaz birkaç dakika içinde açılır.</div>', true); }
          else if (blocked) { blocked = ''; if (dlg) { dlg.remove(); dlg = null; } }
          paint();
        }).catch(function () {});
    };
    addEventListener('renstek-readonly', function () { st.demo = st.demo || {}; st.demo.expired = true; paint(); if (!said.ro) { said.ro = 1; info(); } });
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', paint); else paint();
    refresh(); setInterval(refresh, 60000);
    return {
      licensed: function () { return !!st.licensed; },
      readOnly: function () { return !st.licensed && !!(st.demo && st.demo.expired); },
      limit: function (k) { return st.licensed ? Infinity : (st.limits || DEF.limits)[k]; },
      // sayı sınırı aşıyorsa uyarı gösterir ve false döner
      ok: function (k, n) {
        if (st.licensed) return true;
        var max = (st.limits || DEF.limits)[k];
        if (n <= max) return true;
        show('Demo sürüm sınırı', '<div>Demo sürümde en fazla <b>' + max + ' ' + (POSMS[k] || k) + '</b> kullanılabilir.</div>');
        return false;
      },
      allow: function (what) {
        if (st.licensed) return true;
        show('Demo sürüm', '<div>' + (what === 'import' ? 'Veri içe aktarma' : 'Yedek alma ve dışa aktarma') + ' demo sürümde kapalıdır.</div>');
        return false;
      },
      info: info
    };
  })();
  window.RenstekDemo = D;

  // ---------- güncelleme bildirimi ----------
  // numaralar 0.1.0'dan yeniden başladı: 0.x.y, eski 1.x.y'den yenidir
  var rank = function (v) { v = String(v).split('.').map(function (x) { return Number(x) || 0; }); return [v[0] === 0 && v[1] > 0 ? 1 : 0, v[0], v[1] || 0, v[2] || 0]; };
  var newer = function (a, b) { a = rank(a); b = rank(b); for (var i = 0; i < 4; i++) { if (a[i] !== b[i]) return a[i] > b[i]; } return false; };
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
