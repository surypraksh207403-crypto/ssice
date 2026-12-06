/* ═══════════════════════════════════════════════════════════
   SSICE — Student portal shell (sidebar + topbar + guard)
   ═══════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  var MENU = [
    { label: 'My Space', links: [
      { page: 'dashboard', icon: 'fa-gauge-high', label: 'Dashboard' },
      { page: 'profile', icon: 'fa-id-card', label: 'My Profile' },
      { page: 'courses', icon: 'fa-book-open', label: 'My Courses' }
    ]},
    { label: 'Academics', links: [
      { page: 'attendance', icon: 'fa-calendar-check', label: 'Attendance' },
      { page: 'exams', icon: 'fa-desktop', label: 'Online Exams' },
      { page: 'results', icon: 'fa-ranking-star', label: 'Results' },
      { page: 'marksheets', icon: 'fa-file-lines', label: 'Marksheets' }
    ]},
    { label: 'Administration', links: [
      { page: 'fees', icon: 'fa-indian-rupee-sign', label: 'My Fees' },
      { page: 'certificates', icon: 'fa-certificate', label: 'Certificates' },
      { page: 'study-material', icon: 'fa-folder-open', label: 'Study Material' }
    ]},
    { label: 'Institute', links: [
      { page: 'notices', icon: 'fa-bullhorn', label: 'Notices' }
    ]}
  ];

  SS.pageReady(function () {
    SS.buildPortalShell({ portal: 'student', menu: MENU });
    return SS.requireRole(['student'], 'login.html');
  });
})();
