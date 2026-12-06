/* ═══════════════════════════════════════════════════════════
   SSICE — Admin portal shell (sidebar + topbar + guard)
   ═══════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  var MENU = [
    { label: 'Overview', links: [
      { page: 'dashboard', icon: 'fa-gauge-high', label: 'Dashboard' }
    ]},
    { label: 'Academics', links: [
      { page: 'students', icon: 'fa-user-graduate', label: 'Students' },
      { page: 'admissions', icon: 'fa-file-signature', label: 'Admissions' },
      { page: 'courses', icon: 'fa-book-open', label: 'Courses' },
      { page: 'batches', icon: 'fa-layer-group', label: 'Batches' },
      { page: 'study-material', icon: 'fa-folder-open', label: 'Study Material' }
    ]},
    { label: 'Operations', links: [
      { page: 'attendance', icon: 'fa-calendar-check', label: 'Attendance' },
      { page: 'fees', icon: 'fa-indian-rupee-sign', label: 'Fees' },
      { page: 'exams', icon: 'fa-pen-to-square', label: 'Examinations' },
      { page: 'results', icon: 'fa-ranking-star', label: 'Results' },
      { page: 'marksheets', icon: 'fa-file-lines', label: 'Marksheets' },
      { page: 'certificates', icon: 'fa-certificate', label: 'Certificates' },
      { page: 'online-exams', icon: 'fa-desktop', label: 'Online MCQ Exams' }
    ]},
    { label: 'People & Notices', links: [
      { page: 'faculty', icon: 'fa-chalkboard-user', label: 'Faculty' },
      { page: 'parents', icon: 'fa-users', label: 'Parents' },
      { page: 'notices', icon: 'fa-bullhorn', label: 'Notices' }
    ]},
    { label: 'System', links: [
      { page: 'reports', icon: 'fa-chart-pie', label: 'Reports' },
      { page: 'settings', icon: 'fa-gear', label: 'Settings' }
    ]}
  ];

  SS.pageReady(function () {
    SS.buildPortalShell({ portal: 'admin', menu: MENU });
    return SS.requireRole(['admin'], 'login.html');
  });
})();
