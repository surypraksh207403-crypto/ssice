/* ═══════════════════════════════════════════════════════════
   SSICE — Login pages engine (admin/student/parent)
   Expects: #loginForm (email, password), #loginError, [data-fill]
   Portal inferred from folder (/admin/, /student/, /parent/).
   ═══════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  var portal = 'admin';
  if (location.pathname.indexOf('/student/') !== -1) portal = 'student';
  else if (location.pathname.indexOf('/parent/') !== -1) portal = 'parent';

  function dashPath() { return 'dashboard.html'; }

  function goNext(user) {
    var next = SS.qs('next');
    if (next && next.indexOf('.html') !== -1) { location.replace(next); return; }
    location.replace(dashPath());
  }

  SS.pageReady(function () {
    var form = document.getElementById('loginForm');
    var errBox = document.getElementById('loginError');
    if (!form) return;

    // demo credential chips
    var demoByPortal = {
      admin: { email: 'admin@ssice.in', pw: 'admin123' },
      student: { email: 'student@ssice.in', pw: 'student123' },
      parent: { email: 'parent@ssice.in', pw: 'parent123' }
    };
    document.querySelectorAll('[data-fill]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var c = demoByPortal[btn.getAttribute('data-fill')] || demoByPortal[portal];
        var apply = function (email, pw) {
          form.email.value = email || c.email;
          form.password.value = pw || c.pw;
        };
        /* demo mode: the admin may have changed the login ID/password —
           read the CURRENT credentials from the local demo database */
        if (window.SSDB && SSDB.mode === 'demo') {
          SSDB.list('demoAccounts').then(function (accs) {
            var acc = (accs || []).filter(function (a) { return a && a.role === portal; })[0];
            if (acc && acc.email) apply(acc.email, acc.pw);
            else apply(c.email, c.pw);
          }).catch(function () { apply(c.email, c.pw); });
        } else {
          apply(c.email, c.pw);
        }
      });
    });

    // already logged in?
    SS.authOnce(4000).then(function (u) {
      if (u && u.role === portal) goNext(u);
    });

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var email = form.email.value.trim();
      var pw = form.password.value;
      var btn = form.querySelector('button[type="submit"]');
      errBox.style.display = 'none';

      if (!email || !pw) {
        errBox.innerHTML = '<i class="fa-solid fa-circle-exclamation"></i> Please enter email and password.';
        errBox.style.display = 'flex';
        return;
      }
      btn.disabled = true;
      btn.innerHTML = '<span class="spinner" style="width:16px;height:16px;border-width:2px;margin:0"></span> Signing in…';

      SSDB.auth.signIn(email, pw).then(function (user) {
        if (user.role !== portal) {
          SSDB.auth.signOut();
          throw new Error('This account is not a ' + portal + ' account. Use the correct portal.');
        }
        SS.toast('Welcome back, ' + user.name + '!', 'success');
        setTimeout(function () { goNext(user); }, 350);
      }).catch(function (err) {
        errBox.innerHTML = '<i class="fa-solid fa-circle-exclamation"></i> ' + SS.esc(err.message || 'Login failed');
        errBox.style.display = 'flex';
        btn.disabled = false;
        btn.innerHTML = '<i class="fa-solid fa-right-to-bracket"></i> Sign In';
      });
    });

    // password visibility toggle
    var pwToggle = document.getElementById('pwToggle');
    if (pwToggle) {
      pwToggle.addEventListener('click', function () {
        var input = form.password;
        var show = input.type === 'password';
        input.type = show ? 'text' : 'password';
        pwToggle.innerHTML = show ? '<i class="fa-solid fa-eye-slash"></i>' : '<i class="fa-solid fa-eye"></i>';
      });
    }
  });
})();
