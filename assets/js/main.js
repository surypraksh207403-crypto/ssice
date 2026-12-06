/* ═══════════════════════════════════════════════════════════
   SSICE — Public site engine (navbar, footer, theme, effects)
   Renders into #siteHeader / #siteFooter present on every page.
   ═══════════════════════════════════════════════════════════ */
(function () {
  'use strict';

  var PAGES = [
    { href: 'index.html', label: 'Home', icon: 'fa-house' },
    { href: 'about.html', label: 'About', icon: 'fa-circle-info' },
    { href: 'courses.html', label: 'Courses', icon: 'fa-book-open' },
    { href: 'admission.html', label: 'Admission', icon: 'fa-file-signature' },
    { href: 'faculty.html', label: 'Faculty', icon: 'fa-chalkboard-user' },
    { href: 'gallery.html', label: 'Gallery', icon: 'fa-images' },
    { href: 'notices.html', label: 'Notices', icon: 'fa-bullhorn' },
    { href: 'results.html', label: 'Results', icon: 'fa-award' },
    { href: 'result-verification.html', label: 'Verify', icon: 'fa-shield-halved' },
    { href: 'contact.html', label: 'Contact', icon: 'fa-envelope' }
  ];

  var LOGO = 'assets/img/logo.svg';
  function rel(path) { // login hub lives at root; adjust if pages moved
    return path;
  }

  function renderHeader() {
    var head = document.getElementById('siteHeader');
    if (!head) return;
    var file = (location.pathname.split('/').pop() || 'index.html');
    var links = PAGES.map(function (p) {
      var active = file === p.href ? ' active' : '';
      return '<a class="nav-link' + active + '" href="' + p.href + '">' + p.label + '</a>';
    }).join('');

    head.innerHTML =
      '<div class="container nav-inner">' +
      '<a class="brand" href="index.html" aria-label="SSICE Home">' +
      '<img src="' + LOGO + '" data-site-img="logo" alt="SSICE Logo">' +
      '<span><span class="brand-name">SSICE</span><br><span class="brand-tag">Grow Your Career With Technology</span></span>' +
      '</a>' +
      '<nav class="nav-links" aria-label="Main navigation">' + links +
      '<a class="btn btn-primary btn-sm nav-cta" href="student/login.html"><i class="fa-solid fa-graduation-cap"></i> Student Login</a>' +
      '</nav>' +
      '<div class="nav-actions">' +
      '<button class="theme-toggle" data-theme-toggle aria-label="Toggle dark mode"><i class="fa-solid fa-moon"></i></button>' +
      '<button class="mobile-toggle" id="mobileToggle" aria-label="Open menu" aria-expanded="false"><i class="fa-solid fa-bars"></i></button>' +
      '</div></div>' +
      '<nav class="mobile-menu" id="mobileMenu" aria-label="Mobile navigation">' +
      PAGES.map(function (p) {
        var active = file === p.href ? ' active' : '';
        return '<a class="nav-link' + active + '" href="' + p.href + '"><i class="fa-solid ' + p.icon + '" style="width:22px"></i> ' + p.label + '</a>';
      }).join('') +
      '<a class="btn btn-primary btn-block" style="margin-top:10px" href="student/login.html"><i class="fa-solid fa-graduation-cap"></i> Student Login</a>' +
      '</nav>';

    document.querySelectorAll('[data-theme-toggle]').forEach(function (b) {
      b.addEventListener('click', function () { SS.toggleTheme(); });
    });

    var toggle = document.getElementById('mobileToggle');
    var menu = document.getElementById('mobileMenu');
    if (toggle && menu) {
      toggle.addEventListener('click', function () {
        var open = menu.classList.toggle('open');
        toggle.setAttribute('aria-expanded', open);
        toggle.innerHTML = open ? '<i class="fa-solid fa-xmark"></i>' : '<i class="fa-solid fa-bars"></i>';
      });
    }
  }

  function renderFooter() {
    var foot = document.getElementById('siteFooter');
    if (!foot) return;
    foot.innerHTML =
      '<div class="container">' +
      '<div class="footer-grid">' +
      '<div class="footer-col">' +
      '<div class="footer-logo"><img src="' + LOGO + '" data-site-img="logo" alt="SSICE Logo"><span class="brand-name">S.S. Institute of Computer Education</span></div>' +
      '<p>SSICE is a premier computer education institute in Kasganj, Uttar Pradesh — offering job-oriented diploma and certificate courses with expert faculty, practical labs and 100% placement assistance.</p>' +
      '<div class="social-row">' +
      '<a href="https://wa.me/917983376963" target="_blank" rel="noopener" aria-label="WhatsApp"><i class="fa-brands fa-whatsapp"></i></a>' +
      '<a href="https://www.facebook.com/ssice.in" target="_blank" rel="noopener" aria-label="Facebook"><i class="fa-brands fa-facebook-f"></i></a>' +
      '<a href="https://www.instagram.com/ssice.in" target="_blank" rel="noopener" aria-label="Instagram"><i class="fa-brands fa-instagram"></i></a>' +
      '<a href="https://www.youtube.com/@ssice" target="_blank" rel="noopener" aria-label="YouTube"><i class="fa-brands fa-youtube"></i></a>' +
      '<a href="mailto:office.ssice@gmail.com" aria-label="Email"><i class="fa-solid fa-envelope"></i></a>' +
      '</div></div>' +
      '<div class="footer-col"><h4>Quick Links</h4><ul>' +
      '<li><a href="about.html"><i class="fa-solid fa-angle-right" style="margin-right:8px"></i>About Us</a></li>' +
      '<li><a href="courses.html"><i class="fa-solid fa-angle-right" style="margin-right:8px"></i>Our Courses</a></li>' +
      '<li><a href="admission.html"><i class="fa-solid fa-angle-right" style="margin-right:8px"></i>Online Admission</a></li>' +
      '<li><a href="faculty.html"><i class="fa-solid fa-angle-right" style="margin-right:8px"></i>Our Faculty</a></li>' +
      '<li><a href="gallery.html"><i class="fa-solid fa-angle-right" style="margin-right:8px"></i>Gallery</a></li>' +
      '<li><a href="notices.html"><i class="fa-solid fa-angle-right" style="margin-right:8px"></i>Notices</a></li>' +
      '</ul></div>' +
      '<div class="footer-col"><h4>Students</h4><ul>' +
      '<li><a href="results.html"><i class="fa-solid fa-angle-right" style="margin-right:8px"></i>Results</a></li>' +
      '<li><a href="result-verification.html"><i class="fa-solid fa-angle-right" style="margin-right:8px"></i>Verify Certificate</a></li>' +
      '<li><a href="student/login.html"><i class="fa-solid fa-angle-right" style="margin-right:8px"></i>Student Portal</a></li>' +
      '<li><a href="parent/login.html"><i class="fa-solid fa-angle-right" style="margin-right:8px"></i>Parent Portal</a></li>' +
      '<li><a href="login.html"><i class="fa-solid fa-angle-right" style="margin-right:8px"></i>Login</a></li>' +
      '</ul></div>' +
      '<div class="footer-col"><h4>Contact Us</h4><ul class="footer-contact">' +
      '<li><i class="fa-solid fa-location-dot"></i><span>Near Vivan International School, Mandawali Chauraha, Dist. Kasganj, Uttar Pradesh – 207403</span></li>' +
      '<li><i class="fa-solid fa-phone"></i><a href="tel:+917983376963">+91 79833 76963</a></li>' +
      '<li><i class="fa-solid fa-envelope"></i><a href="mailto:office.ssice@gmail.com">office.ssice@gmail.com</a></li>' +
      '<li><i class="fa-solid fa-globe"></i><a href="index.html">ssice.in</a></li>' +
      '</ul></div>' +
      '</div>' +
      '<div class="footer-bottom">' +
      '<span>© ' + new Date().getFullYear() + ' <strong>S.S. Institute of Computer Education (SSICE)</strong>. All rights reserved.</span>' +
      '<span>Grow Your Career With Technology <i class="fa-solid fa-heart" style="color:var(--accent)"></i></span>' +
      '</div></div>';
  }

  function initEffects() {
    var header = document.getElementById('siteHeader');
    if (header) {
      var onScroll = function () { header.classList.toggle('scrolled', window.scrollY > 8); };
      window.addEventListener('scroll', onScroll, { passive: true }); onScroll();
    }
    // back to top
    var bt = document.createElement('button');
    bt.className = 'back-top'; bt.setAttribute('aria-label', 'Back to top');
    bt.innerHTML = '<i class="fa-solid fa-arrow-up"></i>';
    document.body.appendChild(bt);
    window.addEventListener('scroll', function () { bt.classList.toggle('show', window.scrollY > 500); }, { passive: true });
    bt.addEventListener('click', function () { window.scrollTo({ top: 0, behavior: 'smooth' }); });

    if (typeof AOS !== 'undefined') AOS.init({ duration: 700, easing: 'ease-out-cubic', once: true, offset: 60 });
    else {
      /* AOS CDN failed — un-hide elements so content is never invisible */
      document.querySelectorAll('[data-aos]').forEach(function (el) {
        el.removeAttribute('data-aos');
        el.removeAttribute('data-aos-delay');
      });
    }

    // animated counters on scroll
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) { SS.animateCounters(en.target); io.unobserve(en.target); }
      });
    }, { threshold: 0.3 });
    document.querySelectorAll('.hero-stats, .stats-strip').forEach(function (s) { io.observe(s); });
    document.querySelectorAll('.counter[data-count]').forEach(function (c) { io.observe(c); });
  }

  SS.pageReady(function () {
    renderHeader();
    renderFooter();
    initEffects();
    SS.applySiteImages();
  });
})();
