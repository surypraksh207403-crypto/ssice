/* ═══════════════════════════════════════════════════════════════════════
   SSICE — demo-data.js
   Offline DEMO database engine (window.SSDEMO) + MINIMAL seed dataset
   (window.SSDEMO_SEED). Loaded BEFORE ssice.js; ssice.js picks it up
   automatically when firebase-config.js has no real config.

   SEED POLICY (v2 — demo content removed):
     The seed contains ONLY the minimum needed to reach the panels in
     demo mode — institute identity (settings), three login accounts,
     the matching auth profiles and two scaffold records (one student,
     one parent) so the student/parent portals don't crash. There are
     NO demo courses, students, batches, fees, notices, gallery,
     questions, exams, attendance or marks. Every list starts empty
     and you add your real data through the admin panel.

   Storage:
     - Database tree persisted in localStorage 'ssice_demo_db_v1'
       as JSON { v:<SEED_VERSION>, db:<tree> }.
     - Auth session persisted in localStorage 'ssice_demo_auth'.
     - If localStorage is unavailable (private mode / quota), falls back
       to an in-memory object with identical behaviour.
     - Cross-tab sync via the 'storage' event: when another tab writes
       'ssice_demo_db_v1', the tree is reloaded and all listeners fire.

   API (mirrors SSDB — every async method returns a Promise):
     mode='demo' · init() · ready · get · list · set · update · push
     remove · inc · onValue · uid() · reset() · auth{currentUser,
     onChange, signIn, signOut, createUser, updatePassword}
   ═══════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';

  /* ═══════════════════════ 1. SMALL UTILITIES ═══════════════════════ */

  function isodt(offsetDays, h, m) {
    var d = new Date(Date.now() + (offsetDays || 0) * 86400000);
    d.setHours(h || 0, m || 0, 0, 0);
    return d.toISOString();
  }

  function clone(v) {
    if (v === undefined || v === null) return v;
    try { return JSON.parse(JSON.stringify(v)); } catch (e) { return v; }
  }

  /* ═══════════════════════ 2. MINIMAL SEED ═══════════════════════ */

  var SESSION = '2025-26';
  var SEED = {};

  /* institute identity — REAL info, shown on the public website */
  SEED.settings = {
    name: 'S.S. Institute of Computer Education',
    shortName: 'SSICE',
    tagline: 'Grow Your Career With Technology.',
    address: 'Near Vivan International School, Mandawali Chauraha, District Kasganj, Uttar Pradesh – 207403',
    phone: '+91 79833 76963',
    email: 'office.ssice@gmail.com',
    website: 'ssice.in',
    mapQuery: 'Mandawali Chauraha Kasganj Uttar Pradesh 207403',
    about: 'SSICE is a premier computer education institute located at Mandawali Chauraha in Kasganj, Uttar Pradesh. Since 2020 we have trained hundreds of students through job-oriented diploma and certificate courses in computer applications, accounting, typing and IT. With experienced faculty, a modern computer lab and personal attention to every student, our mission is simple — grow your career with technology.',
    admissionOpen: true,
    sessionYear: SESSION,
    passingPercent: 33
  };

  /* counters — all zero, they grow with your real data */
  SEED.counters = {
    students: 0, admissions: 0, receipts: 0,
    certificates: 0, marksheets: 0, applications: 0
  };

  /* scaffold student + parent — prevents crash when you sign in with the
     demo student/parent accounts. Replace with real records via admin. */
  SEED.students = {
    stu_01: {
      admissionNo: 'SSICE-DEMO-001', rollNo: 'DEMO-001', registrationNo: 'REG-DEMO-001',
      firstName: 'Demo', lastName: 'Student', fatherName: '', motherName: '',
      dob: '', gender: 'Male', email: 'student@ssice.in', phone: '',
      address: '', city: 'Kasganj', state: 'Uttar Pradesh', pin: '207403',
      courseId: '', batchId: '',
      admissionDate: '', session: SESSION, status: 'active', photo: '',
      parentId: 'par_1', createdAt: isodt(0, 9, 0)
    }
  };

  SEED.parents = {
    par_1: {
      name: 'Demo Parent', phone: '', email: 'parent@ssice.in',
      occupation: '', address: '',
      studentIds: { stu_01: true },
      createdAt: isodt(0, 9, 0)
    }
  };

  /* auth profiles for the three demo accounts */
  SEED.users = {
    demo_admin: { role: 'admin', name: 'Administrator', email: 'admin@ssice.in', refId: '', createdAt: isodt(0, 9, 0) },
    demo_stu: { role: 'student', name: 'Demo Student', email: 'student@ssice.in', refId: 'stu_01', createdAt: isodt(0, 9, 0) },
    demo_par: { role: 'parent', name: 'Demo Parent', email: 'parent@ssice.in', refId: 'par_1', createdAt: isodt(0, 9, 0) }
  };

  /* demo-only credentials (plaintext by design — demo mode is local-only) */
  SEED.demoAccounts = {
    'admin@ssice.in': { email: 'admin@ssice.in', pw: 'admin123', uid: 'demo_admin', name: 'Administrator', role: 'admin', refId: '' },
    'student@ssice.in': { email: 'student@ssice.in', pw: 'student123', uid: 'demo_stu', name: 'Demo Student', role: 'student', refId: 'stu_01' },
    'parent@ssice.in': { email: 'parent@ssice.in', pw: 'parent123', uid: 'demo_par', name: 'Demo Parent', role: 'parent', refId: 'par_1' }
  };

  /* expose the seed for admin/setup.html (Firebase push) */
  window.SSDEMO_SEED = SEED;

  /* ═══════════════════════ 3. DEMO DATABASE ENGINE ═══════════════════════ */
  /* ═══════════════════════ 3. DEMO DATABASE ENGINE ═══════════════════════ */

  var DB_KEY = 'ssice_demo_db_v1';
  var AUTH_KEY = 'ssice_demo_auth';
  var SEED_VERSION = 2;

  var storageOk = (function () {
    try {
      if (typeof localStorage === 'undefined') return false;
      var probe = '__ssice_probe__';
      localStorage.setItem(probe, '1');
      localStorage.removeItem(probe);
      return true;
    } catch (e) { return false; }
  })();

  var db = {};                 /* in-memory tree (source of truth) */
  var session = null;          /* {uid,email,name,role,refId} | null */
  var memAuth = null;          /* session fallback when storage unavailable */
  var listeners = [];          /* {path, cb} */
  var authListeners = [];      /* {cb} */
  var lastPersisted = '';      /* last serialized db we wrote/accepted */
  var readyPromise = null;
  var storageHooked = false;

  /* ---------- localStorage wrappers (never throw) ---------- */
  function lsGet(k) { try { return storageOk ? localStorage.getItem(k) : null; } catch (e) { return null; } }
  function lsSet(k, v) { if (!storageOk) return; try { localStorage.setItem(k, v); } catch (e) { /* quota/private mode */ } }
  function lsDel(k) { try { if (storageOk) localStorage.removeItem(k); } catch (e) { } }

  /* ---------- tree helpers ---------- */
  function pathParts(p) { return String(p || '').split('/').filter(function (x) { return x !== ''; }); }

  function getNode(p) {
    var parts = pathParts(p);
    var node = db;
    for (var i = 0; i < parts.length; i++) {
      if (node === null || typeof node !== 'object') return null;
      if (!Object.prototype.hasOwnProperty.call(node, parts[i])) return null;
      node = node[parts[i]];
    }
    return node === undefined ? null : node;
  }

  function setNode(p, v) {
    var parts = pathParts(p);
    if (!parts.length) {                       /* root */
      db = (v && typeof v === 'object' && !Array.isArray(v)) ? v : {};
      return;
    }
    var node = db;
    for (var i = 0; i < parts.length - 1; i++) {
      var next = node[parts[i]];
      if (next === null || typeof next !== 'object' || Array.isArray(next)) {
        next = {};
        node[parts[i]] = next;
      }
      node = next;
    }
    var last = parts[parts.length - 1];
    if (v === null || v === undefined) delete node[last];
    else node[last] = v;
  }

  /* ---------- persistence ---------- */
  function serializeDb() { return JSON.stringify({ v: SEED_VERSION, db: db }); }
  function persist() {
    lastPersisted = serializeDb();
    lsSet(DB_KEY, lastPersisted);
  }

  /* ---------- listeners ---------- */
  function related(a, b) {
    if (a === b) return true;
    if (!a || !b) return true;                 /* root matches everything */
    return a.indexOf(b + '/') === 0 || b.indexOf(a + '/') === 0;
  }
  function fireEntry(entry) {
    try { entry.cb(clone(getNode(entry.path))); }
    catch (e) { if (window.console) console.error('SSDEMO listener error:', e); }
  }
  function notify(changedPath) {
    /* keep auth session fresh when the signed-in user's profile node changes */
    if (session && session.uid &&
        (changedPath === 'users/' + session.uid ||
         changedPath.indexOf('users/' + session.uid + '/') === 0)) {
      refreshSession();
    }
    for (var i = 0; i < listeners.length; i++) {
      if (related(changedPath, listeners[i].path)) fireEntry(listeners[i]);
    }
  }
  function notifyAll() {
    for (var i = 0; i < listeners.length; i++) fireEntry(listeners[i]);
  }

  /* ---------- key generator (chronologically sortable, unique) ---------- */
  function genKey() {
    return 'k' + Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
  }

  /* ---------- cross-tab sync ---------- */
  function hookStorage() {
    if (storageHooked) return;
    storageHooked = true;
    if (typeof window === 'undefined' || !window.addEventListener) return;
    window.addEventListener('storage', function (e) {
      if (!e || e.key !== DB_KEY) return;
      if (e.newValue === null) {               /* wiped by another tab */
        seedDb();
        persist();
        notifyAll();
        return;
      }
      if (e.newValue === lastPersisted) return; /* our own write echoed */
      try {
        var parsed = JSON.parse(e.newValue);
        if (parsed && typeof parsed === 'object' && parsed.db && typeof parsed.db === 'object') {
          db = parsed.db;
          lastPersisted = e.newValue;
          notifyAll();
        }
      } catch (err) { /* corrupt payload — ignore */ }
    });
  }

  /* ---------- seeding ---------- */
  function seedDb() {
    db = {};
    /* seed = SSDB.set of each top node */
    Object.keys(window.SSDEMO_SEED).forEach(function (k) {
      setNode(k, clone(window.SSDEMO_SEED[k]));
    });
  }

  function loadOrSeed() {
    var raw = lsGet(DB_KEY);
    if (raw) {
      try {
        var parsed = JSON.parse(raw);
        if (parsed && parsed.v === SEED_VERSION && parsed.db && typeof parsed.db === 'object') {
          db = parsed.db;
          lastPersisted = raw;
          return;
        }
      } catch (e) { /* fall through to reseed */ }
    }
    seedDb();
    persist();
  }

  /* ═══════════════════════ 4. AUTH ═══════════════════════ */

  function normEmail(e) { return String(e || '').trim().toLowerCase(); }
  function safeKey(s) { return String(s).replace(/[.#$/[\]]/g, '_'); }

  function accountNodes() { return ['demoAccounts', '__demoAccounts']; }

  function scanAccounts(matchFn) {
    var nodes = accountNodes();
    for (var i = 0; i < nodes.length; i++) {
      var node = getNode(nodes[i]);
      if (!node || typeof node !== 'object') continue;
      var keys = Object.keys(node);
      for (var j = 0; j < keys.length; j++) {
        var rec = node[keys[j]];
        if (rec && typeof rec === 'object' && matchFn(rec, keys[j])) {
          return { node: nodes[i], key: keys[j], rec: rec };
        }
      }
    }
    return null;
  }
  function findAccountByEmail(email) {
    var ne = normEmail(email);
    if (!ne) return null;
    return scanAccounts(function (rec) { return normEmail(rec.email) === ne; });
  }
  function findAccountByUid(uid) {
    if (!uid) return null;
    return scanAccounts(function (rec) { return rec.uid === uid; });
  }

  /* Demo parity: students can sign in with Roll No — resolve to stored loginEmail */
  function resolveDemoId(raw) {
    var em = String(raw || '').trim();
    if (!em || em.indexOf('@') !== -1) return Promise.resolve(em);
    var norm = em.toLowerCase().replace(/\s+/g, '');
    var list = getNode('students') || {};
    var email = '';
    Object.keys(list).forEach(function (k) {
      if (email) return;
      var s = list[k] || {};
      if (String(s.rollNo || '').trim().toLowerCase().replace(/\s+/g, '') === norm) {
        email = String(s.loginEmail || '').trim();
      }
    });
    if (!email) email = norm + '@ssice.in';
    if (email.indexOf('@') === -1) email += '@ssice.in';
    return Promise.resolve(email);
  }

  /* build session from account record, enriched by users/{uid} profile */
  function sessionFromAccount(rec) {
    var s = {
      uid: rec.uid || '',
      email: rec.email || '',
      name: rec.name || '',
      role: rec.role || '',
      refId: rec.refId || ''
    };
    if (s.uid) {
      var u = getNode('users/' + s.uid);
      if (u && typeof u === 'object') {
        if (!s.name && u.name) s.name = u.name;
        if (!s.role && u.role) s.role = u.role;
        if (!s.refId && u.refId) s.refId = u.refId;
      }
    }
    return s;
  }

  function readSession() {
    if (storageOk) {
      try {
        var raw = lsGet(AUTH_KEY);
        if (raw) {
          var s = JSON.parse(raw);
          if (s && s.uid) return s;
        }
      } catch (e) { /* fall back to memory */ }
    }
    return memAuth;
  }
  function writeSession(s) {
    memAuth = s;
    if (!storageOk) return;
    if (s) lsSet(AUTH_KEY, JSON.stringify(s));
    else lsDel(AUTH_KEY);
  }
  function notifyAuth() {
    var snap = session ? Object.assign({}, session) : null;
    for (var i = 0; i < authListeners.length; i++) {
      try { authListeners[i].cb(snap ? Object.assign({}, snap) : null); }
      catch (e) { if (window.console) console.error('SSDEMO auth listener error:', e); }
    }
  }
  /* re-sync session fields after users/{uid} is written/updated */
  function refreshSession() {
    var hit = findAccountByUid(session.uid) || findAccountByEmail(session.email);
    if (!hit) return;
    var fresh = sessionFromAccount(hit.rec);
    if (fresh.role || fresh.name || fresh.refId) {
      session = fresh;
      writeSession(session);
      notifyAuth();
    }
  }

  var auth = {
    currentUser: function () { return session ? Object.assign({}, session) : null; },

    onChange: function (cb) {
      if (typeof cb !== 'function') return function () { };
      var entry = { cb: cb };
      authListeners.push(entry);
      try { cb(session ? Object.assign({}, session) : null); }
      catch (e) { if (window.console) console.error('SSDEMO auth listener error:', e); }
      return function () {
        var i = authListeners.indexOf(entry);
        if (i >= 0) authListeners.splice(i, 1);
      };
    },

    signIn: function (email, pw) {
      return new Promise(function (resolve, reject) {
        resolveDemoId(email).then(function (em) {
          var hit = findAccountByEmail(em);
          if (!hit || String(hit.rec.pw) !== String(pw)) {
            reject(new Error('Invalid email or password'));
            return;
          }
          session = sessionFromAccount(hit.rec);
          writeSession(session);
          notifyAuth();
          resolve(Object.assign({}, session));
        });
      });
    },

    signOut: function () {
      session = null;
      writeSession(null);
      notifyAuth();
      return Promise.resolve();
    },

    createUser: function (email, pw) {
      return new Promise(function (resolve, reject) {
        var ne = normEmail(email);
        if (!ne || !/^\S+@\S+\.\S+$/.test(ne)) { reject(new Error('Please enter a valid email address')); return; }
        if (!pw || String(pw).length < 6) { reject(new Error('Password must be at least 6 characters')); return; }
        if (findAccountByEmail(ne)) { reject(new Error('This email already has an account')); return; }

        var uid = genKey();
        var rec = { email: ne, pw: String(pw), uid: uid, name: '', role: '', refId: '' };
        var path = '__demoAccounts/' + safeKey(ne);
        setNode(path, clone(rec));
        persist();
        notify(path);

        /* auto sign-in ONLY when nobody is signed in (setup.html first admin);
           when a session exists (admin adding users) the current session is untouched */
        if (!session) {
          session = sessionFromAccount(rec);
          writeSession(session);
          notifyAuth();
        }
        resolve({ uid: uid });
      });
    },

    updatePassword: function (pw) {
      return new Promise(function (resolve, reject) {
        if (!session) { reject(new Error('Not signed in')); return; }
        if (!pw || String(pw).length < 6) { reject(new Error('Password must be at least 6 characters')); return; }
        var hit = findAccountByUid(session.uid) || findAccountByEmail(session.email);
        if (!hit) { reject(new Error('Account record not found')); return; }
        var rec = clone(hit.rec);
        rec.pw = String(pw);
        setNode(hit.node + '/' + hit.key, rec);
        persist();
        notify(hit.node + '/' + hit.key);
        resolve();
      });
    },

    updateEmail: function (newEmail) {
      return new Promise(function (resolve, reject) {
        if (!session) { reject(new Error('Not signed in')); return; }
        var ne = normEmail(newEmail);
        if (!ne || !/^\S+@\S+\.\S+$/.test(ne)) { reject(new Error('Please enter a valid email address')); return; }
        var hit = findAccountByUid(session.uid) || findAccountByEmail(session.email);
        if (!hit) { reject(new Error('Account record not found')); return; }
        if (normEmail(hit.rec.email) !== ne && findAccountByEmail(ne)) {
          reject(new Error('This email is already used by another account')); return;
        }
        var rec = clone(hit.rec);
        rec.email = ne;
        setNode(hit.node + '/' + hit.key, rec);
        /* keep the users/{uid} profile email in sync */
        if (rec.uid) {
          var u = getNode('users/' + rec.uid);
          if (u && typeof u === 'object') {
            var uu = Object.assign({}, u, { email: ne });
            setNode('users/' + rec.uid, uu);
            notify('users/' + rec.uid);
          }
        }
        persist();
        notify(hit.node + '/' + hit.key);
        /* refresh the live session so the new login ID is used immediately */
        session = sessionFromAccount(rec);
        writeSession(session);
        notifyAuth();
        resolve();
      });
    }
  };

  /* ═══════════════════════ 5. SSDB-COMPATIBLE API ═══════════════════════ */

  function get(path) {
    return Promise.resolve(clone(getNode(path)));
  }

  function list(path) {
    var node = getNode(path);
    if (node === null || typeof node !== 'object' || Array.isArray(node)) return Promise.resolve([]);
    var rows = Object.keys(node).sort().map(function (k) {
      var v = node[k];
      if (v && typeof v === 'object' && !Array.isArray(v)) return Object.assign({ id: k }, clone(v));
      var row = { id: k };
      row.value = clone(v);
      return row;
    });
    return Promise.resolve(rows);
  }

  function set(path, value) {
    var norm = pathParts(path).join('/');
    setNode(path, value === undefined ? null : clone(value));
    persist();
    notify(norm);
    return Promise.resolve(clone(getNode(norm)));
  }

  function update(path, partialObj) {
    var norm = pathParts(path).join('/');
    var cur = getNode(path);
    var base = (cur && typeof cur === 'object' && !Array.isArray(cur)) ? cur : {};
    var merged = Object.assign({}, base);
    Object.keys(partialObj || {}).forEach(function (k) {
      if (partialObj[k] === undefined) return;
      if (partialObj[k] === null) delete merged[k];   /* firebase semantics: null deletes */
      else merged[k] = clone(partialObj[k]);
    });
    setNode(path, merged);
    persist();
    notify(norm);
    return Promise.resolve(clone(getNode(norm)));
  }

  function push(path, value) {
    var norm = pathParts(path).join('/');
    var key = genKey();
    var childPath = norm ? norm + '/' + key : key;
    while (getNode(childPath) !== null) {
      key = genKey();
      childPath = norm ? norm + '/' + key : key;
    }
    setNode(childPath, value === undefined ? null : clone(value));
    persist();
    notify(childPath);
    return Promise.resolve(key);
  }

  function remove(path) {
    var norm = pathParts(path).join('/');
    setNode(path, null);
    persist();
    notify(norm);
    return Promise.resolve();
  }

  function inc(path, delta) {
    var norm = pathParts(path).join('/');
    var d = (delta === undefined || delta === null) ? 1 : (Number(delta) || 0);
    var cur = getNode(path);
    var n = (typeof cur === 'number' && isFinite(cur)) ? cur : (parseFloat(cur) || 0);
    var next = n + d;
    setNode(path, next);
    persist();
    notify(norm);
    return Promise.resolve(next);
  }

  function onValue(path, cb) {
    if (typeof cb !== 'function') return function () { };
    var entry = { path: pathParts(path).join('/'), cb: cb };
    listeners.push(entry);
    fireEntry(entry);                            /* immediate initial fire */
    return function () {
      var i = listeners.indexOf(entry);
      if (i >= 0) listeners.splice(i, 1);
    };
  }

  function reset() {
    lsDel(DB_KEY);                               /* wipe demo database */
    seedDb();                                    /* reseed from SSDEMO_SEED */
    persist();
    notifyAll();
    return Promise.resolve();
  }

  /* ═══════════════════════ 6. BOOTSTRAP ═══════════════════════ */

  function init() {
    if (!readyPromise) {
      readyPromise = new Promise(function (resolve) {
        hookStorage();                           /* cross-tab sync listener */
        loadOrSeed();                            /* load from localStorage or seed */
        session = readSession();                 /* restore persisted session */
        resolve();
      });
    }
    return readyPromise;
  }

  window.SSDEMO = {
    mode: 'demo',
    init: init,
    ready: null,
    get: get,
    list: list,
    set: set,
    update: update,
    push: push,
    remove: remove,
    inc: inc,
    onValue: onValue,
    uid: genKey,
    reset: reset,
    auth: auth
  };

  /* ready = init() result; init() is idempotent so ssice.js's own
     impl.init() call returns this same promise */
  window.SSDEMO.ready = init();
})();
