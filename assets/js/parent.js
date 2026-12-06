/* ═══════════════════════════════════════════════════════════
   SSICE — Parent portal shell (sidebar + topbar + guard)
   ═══════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  var MENU = [
    { label: 'My Children', links: [
      { page: 'dashboard', icon: 'fa-gauge-high', label: 'Dashboard' },
      { page: 'child-profile', icon: 'fa-id-card', label: 'Child Profile' }
    ]},
    { label: 'Academics', links: [
      { page: 'attendance', icon: 'fa-calendar-check', label: 'Attendance' },
      { page: 'results', icon: 'fa-ranking-star', label: 'Results' }
    ]},
    { label: 'Administration', links: [
      { page: 'fees', icon: 'fa-indian-rupee-sign', label: 'Fees' }
    ]},
    { label: 'Institute', links: [
      { page: 'notices', icon: 'fa-bullhorn', label: 'Notices' }
    ]}
  ];

  SS.pageReady(function () {
    SS.buildPortalShell({ portal: 'parent', menu: MENU });
    return SS.requireRole(['parent'], 'login.html');
  });
})();
