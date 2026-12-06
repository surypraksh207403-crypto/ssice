/* ═════════════════════════════════════════════════════════════
   SSICE — Firebase adapter (implements the SSDB interface)
   Active automatically when firebase-config.js has a real config.

   DATA NAMESPACE:
   Every SSICE path is automatically stored under "ssice/…" in the
   Realtime Database (ssice/users, ssice/students, ssice/courses…).
   This keeps the old Practice Zone website's nodes (users, quizzes,
   results, progress, typing_tests) completely untouched — both
   websites run side by side on the same Firebase project.

   LOGIN CONVENIENCE:
   Students migrated from the old website can sign in with just
   their Roll No (e.g. ADCA001) — "@ssice.in" is appended
   automatically. Old passwords shorter than 6 characters were
   stored with "ssice" appended; that variant is retried silently.
   ═════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  var cfg = window.SSICE_FIREBASE_CONFIG;
  var valid = !!(cfg && cfg.apiKey && cfg.databaseURL &&
    String(cfg.apiKey).indexOf('PASTE') !== 0 &&
    typeof firebase !== 'undefined');
  if (!valid) return; // -> ssice.js falls back to demo engine

  try { firebase.app(); } catch (e) { /* noop */ }
  if (firebase.apps.length === 0) firebase.initializeApp(cfg);
  var rtdb = firebase.database();
  var secondary = null;

  /* SSICE namespace — all data lives under this node */
  var NS = 'ssice';
  function ns(p) {
    p = String(p || '').replace(/^\/+/, '').replace(/\/+$/, '');
    return p ? NS + '/' + p : NS;
  }

  function snapshotToList(snap) {
    var out = [];
    snap.forEach(function (c) {
      var v = c.val();
      if (v && typeof v === 'object') out.push(Object.assign({ id: c.key }, v));
      else out.push({ id: c.key, value: v });
    });
    return out;
  }

  function snapshotToArray(snap) { return snapshotToList(snap); }

  var state = { user: null };

  /* Login ID resolution: students can sign in with their Roll No (e.g. DCA-001)
     instead of the full login email. We look up ssice/students for a matching
     rollNo and use that record's loginEmail; fallback = <id>@ssice.in. */
  function resolveLoginId(raw) {
    var em = String(raw || '').trim();
    if (!em || em.indexOf('@') !== -1) return Promise.resolve(em);
    var norm = em.toLowerCase().replace(/\s+/g, '');
    return rtdb.ref(ns('students')).get().then(function (snap) {
      var email = '';
      snap.forEach(function (c) {
        if (email) return;
        var s = c.val() || {};
        if (String(s.rollNo || '').trim().toLowerCase().replace(/\s+/g, '') === norm) {
          email = String(s.loginEmail || '').trim();
        }
      });
      return email || (norm + '@ssice.in');
    }).catch(function () { return norm + '@ssice.in'; });
  }

  function loadProfile(fu) {
    return rtdb.ref(ns('users/' + fu.uid)).get().then(function (snap) {
      var p = snap.val() || {};
      return {
        uid: fu.uid, email: fu.email || p.email || '',
        name: p.name || fu.displayName || (fu.email || '').split('@')[0],
        role: p.role || 'student', refId: p.refId || ''
      };
    });
  }

  function secondaryApp() {
    if (!secondary) secondary = firebase.initializeApp(cfg, 'SSICE-Secondary');
    return secondary;
  }

  window.__SSDB_FIREBASE = {
    mode: 'firebase',
    init: function () { return Promise.resolve(); },
    ready: Promise.resolve(),

    get: function (path) {
      return rtdb.ref(ns(path)).get().then(function (s) { return s.val(); });
    },
    list: function (path) {
      return rtdb.ref(ns(path)).get().then(snapshotToList);
    },
    set: function (path, value) { return rtdb.ref(ns(path)).set(value); },
    update: function (path, obj) { return rtdb.ref(ns(path)).update(obj); },
    push: function (path, value) {
      var ref = rtdb.ref(ns(path)).push();
      return ref.set(value).then(function () { return ref.key; });
    },
    remove: function (path) { return rtdb.ref(ns(path)).remove(); },
    inc: function (path, delta) {
      return rtdb.ref(ns(path)).transaction(function (cur) { return (Number(cur) || 0) + delta; });
    },
    onValue: function (path, cb) {
      var ref = rtdb.ref(ns(path));
      var handler = function (snap) { cb(snap.val()); };
      ref.on('value', handler, function () { cb(null); });
      return function () { ref.off('value', handler); };
    },
    uid: function () { return rtdb.ref().push().key; },

    auth: {
      currentUser: function () { return state.user; },
      onChange: function (cb) {
        return firebase.auth().onAuthStateChanged(function (fu) {
          if (!fu) { state.user = null; cb(null); return; }
          loadProfile(fu).then(function (u) { state.user = u; cb(u); })
            .catch(function () { state.user = null; cb(null); });
        });
      },
      signIn: function (email, pw) {
        var pwStr = String(pw || '');
        return resolveLoginId(email).then(function (em0) {
          var em = String(em0 || '').trim();
          if (em && em.indexOf('@') === -1) em += '@ssice.in';
          return firebase.auth().signInWithEmailAndPassword(em, pwStr)
            .then(function (cred) { return loadProfile(cred.user); })
            .catch(function (err) {
              /* migrated old-website accounts: passwords shorter than 6 chars
                 were created with 'ssice' appended — retry transparently */
              if (em.slice(-9) === '@ssice.in' && pwStr && pwStr.length < 6 &&
                  pwStr.length + 5 >= 6) {
                return firebase.auth().signInWithEmailAndPassword(em, pwStr + 'ssice')
                  .then(function (cred) { return loadProfile(cred.user); })
                  .catch(function () { throw new Error('Invalid email or password'); });
              }
              throw new Error('Invalid email or password');
            });
        });
      },
      signOut: function () { return firebase.auth().signOut(); },
      createUser: function (email, pw) {
        var app = secondaryApp();
        return app.auth().createUserWithEmailAndPassword(email, pw)
          .then(function (cred) {
            var uid = cred.user.uid;
            return app.auth().signOut().then(function () { return { uid: uid }; });
          })
          .catch(function (err) {
            throw new Error(err && err.code === 'auth/email-already-in-use'
              ? 'This email already has an account' : (err && err.message) || 'Could not create account');
          });
      },
      updatePassword: function (pw) {
        var cu = firebase.auth().currentUser;
        if (!cu) return Promise.reject(new Error('Not signed in'));
        return cu.updatePassword(pw);
      },
      updateEmail: function (newEmail) {
        var cu = firebase.auth().currentUser;
        if (!cu) return Promise.reject(new Error('Not signed in'));
        return cu.updateEmail(newEmail).then(function () {
          /* keep the ssice/users/{uid} profile email in sync (best effort) */
          return rtdb.ref(ns('users/' + cu.uid)).update({ email: newEmail }).catch(function () { });
        }).catch(function (err) {
          var code = (err && err.code) || '';
          if (code.indexOf('requires-recent-login') !== -1) {
            throw new Error('Firebase needs a recent sign-in — please log out, log in again and then change the login ID.');
          }
          if (code.indexOf('invalid-email') !== -1) throw new Error('Please enter a valid email address');
          if (code.indexOf('email-already-in-use') !== -1) throw new Error('This email is already used by another account');
          throw new Error((err && err.message) || 'Could not update login ID');
        });
      }
    }
  };
})();
