/* ═══════════════════════════════════════════════════════════
   SSICE — Core library: SS helpers + SSDB database layer
   Works in both Firebase mode and offline Demo mode.
   ═══════════════════════════════════════════════════════════ */
(function () {
  'use strict';

  /* ---------- SSDB: pick implementation ---------- */
  var impl = window.__SSDB_FIREBASE || window.SSDEMO || null;
  if (!impl) {
    // demo-data.js missing entirely — minimal in-memory fallback so pages don't crash
    impl = {
      mode: 'demo', init: function () { return Promise.resolve(); }, ready: Promise.resolve(),
      get: function () { return Promise.resolve(null); }, list: function () { return Promise.resolve([]); },
      set: function () { return Promise.resolve(); }, update: function () { return Promise.resolve(); },
      push: function (p, v) { return Promise.resolve('k' + Date.now()); },
      remove: function () { return Promise.resolve(); }, inc: function () { return Promise.resolve(); },
      onValue: function () { return function () {}; },
      uid: function () { return 'k' + Date.now() + Math.random().toString(36).slice(2, 7); },
      auth: {
        currentUser: function () { return null; }, onChange: function () { return function () {}; },
        signIn: function () { return Promise.reject(new Error('No database available')); },
        signOut: function () { return Promise.resolve(); },
        createUser: function () { return Promise.reject(new Error('No database available')); },
        updatePassword: function () { return Promise.reject(new Error('No database available')); },
        updateEmail: function () { return Promise.reject(new Error('No database available')); }
      }
    };
  }

  var dbReady = (typeof impl.init === 'function' ? impl.init() : Promise.resolve()) || Promise.resolve();

  var SSDB = {
    mode: impl.mode,
    ready: dbReady,
    get: function (p) { return dbReady.then(function () { return impl.get(p); }); },
    list: function (p) { return dbReady.then(function () { return impl.list(p); }); },
    set: function (p, v) { return dbReady.then(function () { return impl.set(p, v); }); },
    update: function (p, o) { return dbReady.then(function () { return impl.update(p, o); }); },
    push: function (p, v) { return dbReady.then(function () { return impl.push(p, v); }); },
    remove: function (p) { return dbReady.then(function () { return impl.remove(p); }); },
    inc: function (p, d) { return dbReady.then(function () { return impl.inc(p, d); }); },
    onValue: function (p, cb) { return impl.onValue(p, cb); },
    uid: function () { return impl.uid(); },
    auth: impl.auth
  };

  /* ---------- SS helpers ---------- */
  var SS = {};

  SS.esc = function (s) {
    if (s === null || s === undefined) return '';
    return String(s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  };

  SS.num = function (v) { var n = Number(v); return isNaN(n) ? 0 : n; };
  SS.nl2br = function (s) { return SS.esc(s).replace(/\n/g, '<br>'); };
  SS.money = function (n) { return '₹' + SS.num(n).toLocaleString('en-IN'); };

  var MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  SS.dateFmt = function (iso) {
    if (!iso) return '—';
    var d = new Date(iso.length === 10 ? iso + 'T00:00:00' : iso);
    if (isNaN(d)) return iso;
    return d.getDate() + ' ' + MONTHS[d.getMonth()] + ' ' + d.getFullYear();
  };
  SS.dateTimeFmt = function (iso) {
    if (!iso) return '—';
    var d = new Date(iso);
    if (isNaN(d)) return iso;
    var h = d.getHours(), m = String(d.getMinutes()).padStart(2, '0');
    var ap = h >= 12 ? 'PM' : 'AM'; h = h % 12 || 12;
    return d.getDate() + ' ' + MONTHS[d.getMonth()] + ' ' + d.getFullYear() + ', ' + h + ':' + m + ' ' + ap;
  };
  SS.monthFmt = function (mk) {
    if (!mk || mk.length < 7) return mk || '';
    var y = mk.slice(0, 4), m = parseInt(mk.slice(5, 7), 10) - 1;
    return (MONTHS[m] || '') + ' ' + y;
  };

  SS.today = function () {
    var d = new Date();
    return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  };
  SS.monthKey = function (date) {
    var d = date ? new Date(date) : new Date();
    return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0');
  };
  SS.dobFmt = SS.dateFmt;

  /* Compact "2-line" scroll box — pehli 2 rows puri dikhengi, teesri row ka
     koi bhi hissa nahi dikhega (peek=0). Baaki rows custom draggable scrollbar
     (.ss-sb) se dekh sakte ho — thumb pakdo aur kheencho, ya track par click karo.
     Native scrollbar CSS se hide hai; wheel/touch native hi chalte hain.
     Returns hidden row count (0 => no scroll needed). */
  SS.twoRowScroll = function (box, peek) {
    if (!box || !box.children.length) return 0;
    var rows = box.children, extra = SS.num(peek) || 0;
    if (rows.length > 2) {
      box.style.maxHeight = (rows[0].offsetHeight + rows[1].offsetHeight + extra) + 'px';
      box.style.overflowY = 'scroll';
      SS.attachScrollBar(box);
    } else {
      box.style.maxHeight = '';
      box.style.overflowY = '';
      SS.detachScrollBar(box);
    }
    return Math.max(rows.length - 2, 0);
  };

  /* Custom draggable scrollbar widget — video jaisi chunky purple thumb.
     Ek hi shared resize listener (leak-safe), per-box sync fn box par stored. */
  SS.attachScrollBar = function (box) {
    if (!box) return;
    var wrap = box.parentElement;
    if (!wrap) return;
    var sb = wrap.querySelector('.ss-sb');
    if (!sb) {
      sb = document.createElement('div');
      sb.className = 'ss-sb';
      sb.setAttribute('aria-hidden', 'true');
      sb.innerHTML = '<div class="ss-sb-thumb"></div>';
      wrap.appendChild(sb);
    }
    var thumb = sb.children[0];
    if (box.__sssbSync) { box.__sssbSync(); return; }

    var dragging = false, startOffY = 0;

    var sync = function () {
      var ch = box.clientHeight, sh = box.scrollHeight;
      if (sh <= ch + 2) { sb.style.display = 'none'; return; }
      sb.style.display = '';
      var trackH = sb.clientHeight;
      if (!trackH) return;
      var th = Math.max(40, Math.round(trackH * ch / sh));
      var maxTop = Math.max(trackH - th, 0);
      var top = (sh - ch) > 0 ? Math.round((box.scrollTop / (sh - ch)) * maxTop) : 0;
      thumb.style.height = th + 'px';
      thumb.style.top = Math.min(Math.max(top, 0), maxTop) + 'px';
    };
    box.__sssbSync = sync;
    box.addEventListener('scroll', sync, { passive: true });

    var yOf = function (e) { return (e.touches && e.touches.length) ? e.touches[0].clientY : e.clientY; };
    var onMove = function (e) {
      if (!dragging || !document.contains(box)) { onUp(); return; }
      var trackH = sb.clientHeight;
      var th = thumb.offsetHeight;
      var maxTop = Math.max(trackH - th, 0);
      var sh = box.scrollHeight, ch = box.clientHeight;
      if (!maxTop || sh <= ch) return;
      var r = sb.getBoundingClientRect();
      var top = Math.min(Math.max(yOf(e) - r.top - startOffY, 0), maxTop);
      box.scrollTop = (top / maxTop) * (sh - ch);
      if (e.cancelable) e.preventDefault();
    };
    var onUp = function () {
      dragging = false;
      thumb.classList.remove('ss-sb-active');
      document.removeEventListener('mousemove', onMove);
      document.removeEventListener('mouseup', onUp);
      document.removeEventListener('touchmove', onMove);
      document.removeEventListener('touchend', onUp);
    };
    var onDown = function (e) {
      var sh = box.scrollHeight, ch = box.clientHeight;
      if (sh <= ch + 2) return;
      var tr = thumb.getBoundingClientRect();
      var y = yOf(e);
      dragging = true;
      if (y >= tr.top - 3 && y <= tr.bottom + 3) {
        startOffY = y - tr.top;             /* thumb par pakda */
      } else {
        var dir = y > (tr.top + tr.bottom) / 2 ? 1 : -1;
        box.scrollTop += dir * ch * 0.85;   /* track par click = page jump */
        startOffY = thumb.offsetHeight / 2;
      }
      thumb.classList.add('ss-sb-active');
      document.addEventListener('mousemove', onMove);
      document.addEventListener('mouseup', onUp);
      document.addEventListener('touchmove', onMove, { passive: false });
      document.addEventListener('touchend', onUp);
      if (e.cancelable) e.preventDefault();
      sync();
    };
    sb.addEventListener('mousedown', onDown);
    sb.addEventListener('touchstart', onDown, { passive: false });

    if (!SS.__sssbResize) {
      SS.__sssbResize = function () {
        var all = document.querySelectorAll('.sec-scroll');
        for (var i = 0; i < all.length; i++) if (all[i].__sssbSync) all[i].__sssbSync();
      };
      window.addEventListener('resize', SS.__sssbResize);
    }
    sync();
    setTimeout(sync, 80);   /* fonts/layout settle */
    setTimeout(sync, 300);
  };

  SS.detachScrollBar = function (box) {
    if (!box) return;
    var wrap = box.parentElement;
    var sb = wrap && wrap.querySelector('.ss-sb');
    if (sb) sb.style.display = 'none';
  };

  SS.grade = function (pct) {
    var p = SS.num(pct);
    if (p >= 90) return 'A+'; if (p >= 80) return 'A'; if (p >= 70) return 'B+';
    if (p >= 60) return 'B'; if (p >= 50) return 'C'; if (p >= 40) return 'D'; return 'F';
  };
  SS.gradeBadge = function (g) {
    var map = { 'A+': 'success', 'A': 'success', 'B+': 'info', 'B': 'info', 'C': 'warn', 'D': 'warn', 'F': 'danger' };
    return '<span class="badge badge-' + (map[g] || 'muted') + '">' + SS.esc(g) + '</span>';
  };

  SS.statusBadge = function (status) {
    var s = String(status || '').toLowerCase();
    var map = {
      active: 'success', completed: 'info', inactive: 'muted',
      pending: 'warn', approved: 'success', rejected: 'danger', enrolled: 'info',
      paid: 'success', partial: 'warn', unpaid: 'danger',
      present: 'success', absent: 'danger', late: 'warn', leave: 'info',
      pass: 'success', fail: 'danger',
      upcoming: 'info', published: 'success',
      cash: 'success', upi: 'info', bank: 'primary', cheque: 'warn',
      public: 'primary', students: 'info', parents: 'warn', all: 'success'
    };
    return '<span class="badge badge-' + (map[s] || 'muted') + '">' + SS.esc(String(status || '—').toUpperCase()) + '</span>';
  };

  SS.qs = function (name) {
    var m = new RegExp('[?&]' + name + '=([^&]*)').exec(location.search);
    return m ? decodeURIComponent(m[1].replace(/\+/g, ' ')) : '';
  };

  /* Convert an SSDB.onValue node payload (object map) into an array of records — same shape as SSDB.list().
     Used together with SSDB.onValue for live (realtime) page updates. */
  SS.toList = function (v) {
    if (!v) return [];
    if (Array.isArray(v)) return v.filter(function (x) { return x && typeof x === 'object'; });
    if (typeof v !== 'object') return [];
    return Object.keys(v).sort().map(function (k) {
      var x = v[k];
      if (x && typeof x === 'object' && !Array.isArray(x)) { if (!x.id) x.id = k; return x; }
      return { id: k, value: x };
    });
  };

  /* ---------- toast ---------- */
  SS.toast = function (msg, type) {
    type = type || 'success';
    var stack = document.querySelector('.toast-stack');
    if (!stack) { stack = document.createElement('div'); stack.className = 'toast-stack'; document.body.appendChild(stack); }
    var icons = { success: 'fa-circle-check', error: 'fa-circle-xmark', warn: 'fa-triangle-exclamation', info: 'fa-circle-info' };
    var t = document.createElement('div');
    t.className = 'toast ' + type;
    t.setAttribute('role', 'status');
    t.innerHTML = '<i class="fa-solid ' + (icons[type] || icons.info) + '"></i><div>' + SS.esc(msg) + '</div>';
    stack.appendChild(t);
    setTimeout(function () { t.classList.add('out'); setTimeout(function () { t.remove(); }, 260); }, 3400);
  };

  /* ---------- modal ---------- */
  SS.modal = function (opts) {
    opts = opts || {};
    var root = document.getElementById('modal-root') || document.body;
    var ov = document.createElement('div');
    ov.className = 'modal-overlay';
    ov.innerHTML =
      '<div class="modal ' + (opts.size === 'lg' ? 'size-lg' : opts.size === 'sm' ? 'size-sm' : '') + '" role="dialog" aria-modal="true">' +
      '<div class="modal-head"><h3>' + SS.esc(opts.title || '') + '</h3>' +
      '<button class="modal-close" aria-label="Close"><i class="fa-solid fa-xmark"></i></button></div>' +
      '<div class="modal-body">' + (opts.body || '') + '</div>' +
      (opts.actions ? '<div class="modal-foot"></div>' : '') +
      '</div>';
    var modal = ov.querySelector('.modal');

    var baseClose = function () {
      ov.style.opacity = '0';
      setTimeout(function () { ov.remove(); }, 150);
      document.removeEventListener('keydown', escFn);
    };
    var close = baseClose;
    if (opts.onClose) close = function () { baseClose(); opts.onClose(); };
    function escFn(e) { if (e.key === 'Escape') close(); }

    ov.querySelector('.modal-close').addEventListener('click', function () { close(); });
    ov.addEventListener('mousedown', function (e) { if (e.target === ov) close(); });
    document.addEventListener('keydown', escFn);
    ov._closeFn = close;

    if (opts.actions) {
      var foot = ov.querySelector('.modal-foot');
      (opts.actions || []).forEach(function (a) {
        var b = document.createElement('button');
        b.className = 'btn ' + (a.cls || 'btn-ghost') + (a.small ? ' btn-sm' : '');
        b.innerHTML = a.icon ? '<i class="fa-solid ' + a.icon + '"></i>' + SS.esc(a.label) : SS.esc(a.label);
        b.addEventListener('click', function () { if (a.onClick) { a.onClick(close, modal, b); } else { close(); } });
        foot.appendChild(b);
      });
    }
    root.appendChild(ov);
    var focusable = modal.querySelector('input, select, textarea, .btn');
    if (focusable) setTimeout(function () { focusable.focus(); }, 60);
    return { close: close, modal: modal };
  };

  SS.closeModal = function () {
    var ov = document.querySelector('.modal-overlay');
    if (ov) {
      if (ov._closeFn) ov._closeFn();
      else ov.remove();
    }
  };

  SS.confirm = function (message, title) {
    return new Promise(function (resolve) {
      var decided = false;
      SS.modal({
        title: title || 'Please Confirm', size: 'sm',
        body: '<div style="display:flex;gap:14px;align-items:flex-start">' +
          '<i class="fa-solid fa-circle-exclamation" style="font-size:1.6rem;color:var(--warn);margin-top:2px"></i>' +
          '<p style="font-weight:500">' + SS.esc(message) + '</p></div>',
        actions: [
          { label: 'Cancel', cls: 'btn-ghost', onClick: function (close) { decided = true; close(); resolve(false); } },
          {
            label: 'Yes, Continue', cls: 'btn-danger', icon: 'fa-check',
            onClick: function (close) { decided = true; close(); resolve(true); }
          }
        ],
        onClose: function () { if (!decided) resolve(false); }
      });
    });
  };

  /* ---------- form utils ---------- */
  SS.serializeForm = function (form) {
    var obj = {};
    new FormData(form).forEach(function (v, k) {
      if (typeof v === 'string') v = v.trim();
      obj[k] = v;
    });
    return obj;
  };
  SS.fillForm = function (form, obj) {
    Object.keys(obj || {}).forEach(function (k) {
      var f = form.querySelector('[name="' + k + '"]');
      if (f) {
        if (f.type === 'checkbox') f.checked = !!obj[k];
        else f.value = obj[k] === null || obj[k] === undefined ? '' : obj[k];
      }
    });
  };

  /* ---------- render utils ---------- */
  SS.avatar = function (name, cls) {
    var parts = String(name || '?').trim().split(/\s+/);
    var ini = (parts[0] ? parts[0][0] : '?') + (parts[1] ? parts[1][0] : '');
    return '<span class="avatar ' + (cls || '') + '">' + SS.esc(ini.toUpperCase()) + '</span>';
  };
  SS.photoAvatar = function (photo, name, cls) {
    if (photo) return '<span class="avatar ' + (cls || '') + '"><img src="' + SS.esc(photo) + '" alt="' + SS.esc(name) + '"></span>';
    return SS.avatar(name, cls);
  };

  SS.empty = function (icon, msg) {
    return '<div class="empty-state"><i class="fa-solid ' + (icon || 'fa-inbox') + '"></i><p>' + SS.esc(msg) + '</p></div>';
  };

  SS.skeletonRows = function (n, cols) {
    cols = cols || 5; n = n || 5;
    var rows = '';
    for (var r = 0; r < n; r++) {
      var cells = '';
      for (var c = 0; c < cols; c++) cells += '<div class="skeleton" style="height:14px;grid-column:span 1"></div>';
      rows += '<div class="skel-row" style="grid-template-columns:repeat(' + cols + ',1fr)">' + cells + '</div>';
    }
    return '<div style="padding:6px 16px">' + rows + '</div>';
  };

  SS.spinnerWrap = function (msg) {
    return '<div class="spinner-wrap"><div class="spinner"></div><span>' + SS.esc(msg || 'Loading…') + '</span></div>';
  };

  /* ---------- csv / download ---------- */
  SS.toCSV = function (headers, rows) {
    var q = function (v) { v = v === null || v === undefined ? '' : String(v); return '"' + v.replace(/"/g, '""') + '"'; };
    var lines = [headers.map(function (h) { return q(h.label); }).join(',')];
    (rows || []).forEach(function (r) {
      lines.push(headers.map(function (h) { return q(typeof h.fmt === 'function' ? h.fmt(r) : r[h.key]); }).join(','));
    });
    return '\uFEFF' + lines.join('\r\n');
  };
  SS.download = function (filename, text, mime) {
    var blob = new Blob([text], { type: mime || 'text/csv;charset=utf-8' });
    var a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = filename;
    document.body.appendChild(a); a.click();
    setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 400);
  };

  SS.debounce = function (fn, ms) {
    var t;
    return function () {
      var args = arguments;
      // eslint-disable-next-line @typescript-eslint/no-this-alias
      var self = this;
      clearTimeout(t);
      t = setTimeout(function () { fn.apply(self, args); }, ms || 300);
    };
  };

  /* ---------- image helpers (site photos uploaded by admin) ---------- */
  /* Read an image File, resize/compress it and return a data-URL string.
     Keeps base64 sizes small so Firebase Realtime DB stays light. */
  SS.compressImage = function (file, maxSide, quality) {
    maxSide = maxSide || 1280; quality = quality || 0.82;
    return new Promise(function (resolve, reject) {
      if (!file) { reject(new Error('No file selected')); return; }
      if (!/^image\//.test(file.type || '')) { reject(new Error('Please choose an image file (JPG / PNG / WebP)')); return; }
      var reader = new FileReader();
      reader.onerror = function () { reject(new Error('Could not read the selected file')); };
      reader.onload = function (e) {
        var dataUrl = String(e.target.result || '');
        /* SVG or already-small images are kept as-is */
        if (/^data:image\/svg/i.test(dataUrl) || (file.size && file.size <= 40 * 1024)) { resolve(dataUrl); return; }
        var img = new Image();
        img.onerror = function () { resolve(dataUrl); }; // fall back to original data-URL
        img.onload = function () {
          try {
            var w = img.naturalWidth || img.width, h = img.naturalHeight || img.height;
            var scale = Math.min(1, maxSide / Math.max(w, h));
            var cw = Math.max(1, Math.round(w * scale)), ch = Math.max(1, Math.round(h * scale));
            var cv = document.createElement('canvas');
            cv.width = cw; cv.height = ch;
            cv.getContext('2d').drawImage(img, 0, 0, cw, ch);
            resolve(cv.toDataURL('image/jpeg', quality));
          } catch (err) { resolve(dataUrl); }
        };
        img.src = dataUrl;
      };
      reader.readAsDataURL(file);
    });
  };

  /* Default site photos — used to match plain <img> tags on every page */
  var SITE_IMG_SUFFIX = { logo: 'logo.svg', hero: 'hero.jpg', about: 'about.jpg' };

  /* Apply admin-uploaded site photos (settings/siteImages) everywhere.
     Matches:  <img data-site-img="logo|hero|about">  (preferred)
     plus a fallback for <img src="…logo.svg|hero.jpg|about.jpg"> tags. */
  SS.applySiteImages = function () {
    return SSDB.get('settings/siteImages').then(function (imgs) {
      if (!imgs || typeof imgs !== 'object') return;
      Object.keys(imgs).forEach(function (key) {
        var url = imgs[key];
        if (!url || typeof url !== 'string') return;
        document.querySelectorAll('[data-site-img="' + key + '"]').forEach(function (el) {
          if (el.tagName === 'IMG' || el.tagName === 'SOURCE') el.src = url;
        });
        var suffix = SITE_IMG_SUFFIX[key];
        if (suffix) {
          document.querySelectorAll('img[src$="' + suffix + '"]').forEach(function (el) {
            if (!el.hasAttribute('data-site-img')) el.src = url;
          });
        }
      });
    }).catch(function () { /* settings not readable — keep defaults */ });
  };

  SS.el = function (tag, cls, html) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (html !== undefined) e.innerHTML = html;
    return e;
  };

  /* ---------- auth ---------- */
  SS.authOnce = function (timeoutMs) {
    return new Promise(function (resolve) {
      var done = false;
      var unsub = SSDB.auth.onChange(function (u) {
        if (done) return; done = true; resolve(u);
      });
      setTimeout(function () { if (!done) { done = true; try { unsub(); } catch (e) {} resolve(null); } }, timeoutMs || 7000);
    });
  };

  SS.requireRole = function (roles, loginPath) {
    return SS.authOnce().then(function (user) {
      if (!user || roles.indexOf(user.role) === -1) {
        var next = encodeURIComponent(location.pathname + location.search);
        location.replace((loginPath || 'login.html') + '?next=' + next);
        return null;
      }
      return user;
    });
  };

  SS.pageReady = function (fn) {
    function run() { Promise.resolve(SSDB.ready).then(function () { return fn(); })
      .catch(function (err) { console.error(err); SS.toast(err.message || 'Something went wrong', 'error'); }); }
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', run);
    else run();
  };

  /* ---------- theme ---------- */
  SS.getTheme = function () { return localStorage.getItem('ssice-theme') || 'light'; };
  SS.setTheme = function (t) {
    document.documentElement.setAttribute('data-theme', t);
    localStorage.setItem('ssice-theme', t);
    document.querySelectorAll('[data-theme-toggle] i').forEach(function (i) {
      i.className = t === 'dark' ? 'fa-solid fa-sun' : 'fa-solid fa-moon';
    });
  };
  SS.initTheme = function () {
    if (SS.getTheme() === 'dark') document.documentElement.setAttribute('data-theme', 'dark');
  };
  SS.initTheme();
  SS.toggleTheme = function () { SS.setTheme(SS.getTheme() === 'dark' ? 'light' : 'dark'); };

  /* ---------- audit (best-effort) ---------- */
  SS.audit = function (user, action, detail) {
    if (!user) return Promise.resolve();
    return SSDB.push('auditLogs', {
      actor: user.name || user.email || '', role: user.role || '',
      action: action || '', detail: detail || '', at: new Date().toISOString()
    }).catch(function () {});
  };

  /* counter animation */
  SS.animateCounters = function (root) {
    (root || document).querySelectorAll('.counter[data-count]').forEach(function (el) {
      if (el._done) return; el._done = true;
      var target = SS.num(el.getAttribute('data-count'));
      var dur = 1400, t0 = null;
      function step(ts) {
        if (!t0) t0 = ts;
        var p = Math.min((ts - t0) / dur, 1);
        var eased = 1 - Math.pow(1 - p, 3);
        el.textContent = Math.round(target * eased).toLocaleString('en-IN');
        if (p < 1) requestAnimationFrame(step);
      }
      requestAnimationFrame(step);
    });
  };

  /* ---------- portal shell (sidebar + topbar) ---------- */
  SS.buildPortalShell = function (opts) {
    var body = document.body;
    var portal = opts.portal || 'admin';           // admin | student | parent
    var page = body.getAttribute('data-page') || '';
    var menu = opts.menu || [];
    var titles = {
      admin: ['SSICE Admin Panel', 'Institute Management'],
      student: ['SSICE Student Portal', 'Grow Your Career With Technology'],
      parent: ['SSICE Parent Portal', 'Grow Your Career With Technology']
    };
    var t = titles[portal] || titles.admin;

    var nav = '';
    menu.forEach(function (group) {
      nav += '<div class="menu-label">' + SS.esc(group.label) + '</div>';
      group.links.forEach(function (l) {
        var active = l.page === page ? ' active' : '';
        nav += '<a class="menu-link' + active + '" href="' + l.page + '.html" ' + (l.page === page ? 'aria-current="page"' : '') + '>' +
          '<i class="fa-solid ' + l.icon + '"></i> ' + SS.esc(l.label) + '</a>';
      });
    });

    var sb = document.getElementById('sidebar');
    if (sb) {
      sb.innerHTML =
        '<div class="sidebar-logo"><img src="' + (portal === 'admin' ? '../' : '../') + 'assets/img/logo.svg" data-site-img="logo" alt="SSICE">' +
        '<span><span class="name">SSICE ' + SS.esc(portal.charAt(0).toUpperCase() + portal.slice(1)) + '</span><br><span class="tag">' + SS.esc(t[1]) + '</span></span></div>' +
        '<nav class="sidebar-nav" aria-label="Portal menu">' + nav + '</nav>' +
        '<div class="sidebar-foot"><div class="sidebar-user"><span id="sbAvatar">' + SS.avatar('…') + '</span>' +
        '<div><div class="su-name" id="sbName">Loading…</div><div class="su-role">' + SS.esc(portal.toUpperCase()) + ' ACCOUNT</div></div></div></div>';
    }

    var tb = document.getElementById('topbar');
    if (tb) {
      var title = (document.title || '').split('|')[0].trim() || t[0];
      tb.innerHTML =
        '<button class="tb-btn sidebar-toggle" id="sbToggle" aria-label="Toggle menu"><i class="fa-solid fa-bars"></i></button>' +
        '<div><div class="tb-title">' + SS.esc(title) + '</div><div class="tb-sub">' + SS.esc(t[1]) + '</div></div>' +
        '<div class="spacer"></div>' +
        '<button class="tb-btn" data-theme-toggle aria-label="Toggle dark mode"><i class="fa-solid fa-moon"></i></button>' +
        '<a class="tb-btn" href="notices.html" aria-label="Notices" title="Notices"><i class="fa-solid fa-bell"></i></a>' +
        '<button class="tb-user" id="userMenuBtn" aria-haspopup="true" aria-expanded="false">' +
        '<span id="tbAvatar">' + SS.avatar('…') + '</span><span><span class="tu-name" id="tbName">Loading…</span><br><span class="tu-role">' + SS.esc(portal.toUpperCase()) + '</span></span>' +
        '</button>' +
        '<div class="menu-pop" id="userMenu">' +
        '<a href="' + (portal === 'admin' ? 'settings.html' : portal === 'student' ? 'profile.html' : 'child-profile.html') + '"><i class="fa-solid fa-user"></i> Profile</a>' +
        '<button class="danger" id="logoutBtn"><i class="fa-solid fa-right-from-bracket"></i> Logout</button>' +
        '</div>';
    }

    document.querySelectorAll('[data-theme-toggle]').forEach(function (b) {
      var ic = b.querySelector('i');
      if (ic) ic.className = SS.getTheme() === 'dark' ? 'fa-solid fa-sun' : 'fa-solid fa-moon';
      b.addEventListener('click', function () { SS.toggleTheme(); });
    });

    // user info + logout
    SS.authOnce().then(function (user) {
      if (!user) return;
      document.querySelectorAll('#sbName,#tbName').forEach(function (e) { e.textContent = user.name; });
      document.querySelectorAll('#sbAvatar,#tbAvatar').forEach(function (e) {
        e.innerHTML = SS.avatar(user.name);
      });
    });
    var logoutBtn = document.getElementById('logoutBtn');
    if (logoutBtn) {
      logoutBtn.addEventListener('click', function () {
        SSDB.auth.signOut().then(function () { location.replace('login.html'); });
      });
    }
    var umBtn = document.getElementById('userMenuBtn');
    var um = document.getElementById('userMenu');
    if (umBtn && um) {
      umBtn.addEventListener('click', function (e) {
        e.stopPropagation();
        var open = um.classList.toggle('open');
        umBtn.setAttribute('aria-expanded', open);
      });
      document.addEventListener('click', function (e) { if (!um.contains(e.target)) um.classList.remove('open'); });
    }

    // mobile sidebar
    var sbToggle = document.getElementById('sbToggle');
    var sidebar = document.getElementById('sidebar');
    if (sbToggle && sidebar) {
      sbToggle.addEventListener('click', function () {
        var open = sidebar.classList.toggle('open');
        if (open) {
          var bd = document.createElement('div');
          bd.className = 'sidebar-backdrop';
          bd.addEventListener('click', function () { sidebar.classList.remove('open'); bd.remove(); });
          document.body.appendChild(bd);
        } else {
          var b2 = document.querySelector('.sidebar-backdrop'); if (b2) b2.remove();
        }
      });
    }

    var pc = document.querySelector('.page-content');
    if (pc) pc.classList.add('page-fade');
    SS.applySiteImages();
    return SS.authOnce();
  };

  window.SS = SS;
  window.SSDB = SSDB;

  /* ---------- mode indicator ----------
     Agar page DEMO (offline) mode me chal raha hai to ek chhota pill dikhega —
     iska matlab browser purana cached build use kar raha hai. Live Firebase build
     me ye pill kabhi nahi dikhta. */
  if (impl.mode !== 'firebase') {
    var addModePill = function () {
      if (document.getElementById('ssModePill')) return;
      var p = document.createElement('div');
      p.id = 'ssModePill';
      p.setAttribute('role', 'status');
      p.title = 'Ye page DEMO (offline) mode me chal raha hai — data save nahi ho raha. Hard refresh karo: Ctrl+Shift+R';
      p.style.cssText = 'position:fixed;left:14px;bottom:14px;z-index:99999;display:flex;align-items:center;gap:8px;' +
        'background:#7c3aed;color:#fff;padding:8px 14px;border-radius:99px;font:600 12px/1 Inter,Arial,sans-serif;' +
        'box-shadow:0 6px 18px rgba(0,0,0,.28);opacity:.95;pointer-events:auto';
      p.innerHTML = '<span style="width:8px;height:8px;border-radius:50%;background:#fbbf24;display:inline-block"></span>DEMO MODE — offline data';
      document.body.appendChild(p);
    };
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', addModePill);
    else addModePill();
  }
})();
