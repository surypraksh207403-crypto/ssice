# SSICE CONTRACT — Read this FULLY before writing any page.

Project: **S.S. Institute of Computer Education (SSICE)** — complete Institute Management System.
Stack: **Pure HTML5 + CSS3 + Vanilla JS + Firebase (Auth + Realtime Database)**. NO PHP, NO Node, NO build step.
Every page is a separate `.html` file that opens independently. Homepage is `index.html`.

## 1. Architecture — how data works (CRITICAL)

Two runtime modes, **identical API**. Pages must NEVER branch on mode.

- **Firebase mode**: active when `assets/js/firebase-config.js` contains a real config.
  Uses Firebase Auth (email/password) + Firebase Realtime Database (compat SDK v10.12.2, gstatic CDN).
- **Demo mode**: active when config is placeholder/missing (this is the sandbox preview).
  Uses a localStorage-backed database (`demo-data.js`) with seeded sample data — fully functional.

Script load order (every page, in this exact order):
1. `https://www.gstatic.com/firebasejs/10.12.2/firebase-app-compat.js`
2. `https://www.gstatic.com/firebasejs/10.12.2/firebase-auth-compat.js`
3. `https://www.gstatic.com/firebasejs/10.12.2/firebase-database-compat.js`
4. `assets/js/firebase-config.js` (relative `../assets/...` inside admin/student/parent/print)
5. `assets/js/firebase-init.js`
6. `assets/js/demo-data.js`
7. `assets/js/ssice.js` (core: `SS` helpers + `SSDB` + auth guards)
8. Portal shell: `assets/js/main.js` (public) / `assets/js/auth.js` (login pages) / `assets/js/admin.js` (admin) / `assets/js/student.js` / `assets/js/parent.js`
9. Optional per-page: `https://cdn.jsdelivr.net/npm/chart.js@4.4.3/dist/chart.umd.min.js`
10. Inline `<script>` with the page logic.

CDN also used: Font Awesome 6.5.2 (`https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.5.2/css/all.min.css`), Google Fonts (Poppins + Inter), AOS 2.3.4 (public pages only, `https://unpkg.com/aos@2.3.4/dist/aos.css` + `aos.js`), GSAP 3.12.5 (index.html only). All libraries are OPTIONAL-at-runtime: pages must not crash if a CDN fails (guard with `typeof` checks).

## 2. SSDB API (in ssice.js + firebase-init.js + demo-data.js)

All methods return **Promises**. Paths are RTDB-style slash paths.

```js
SSDB.get(path)                  // -> value|null   e.g. SSDB.get('students/'+id)
SSDB.list(path)                 // -> [{id:'key', ...value}, ...] sorted by key; [] if none
SSDB.set(path, value)           // replace node
SSDB.update(path, partialObj)   // shallow merge at that node
SSDB.push(path, value)          // -> newKey (string)
SSDB.remove(path)
SSDB.inc(path, delta)           // atomic number increment (counters)
SSDB.onValue(path, cb)          // realtime listener cb(value|null); returns unsubscribe fn
SSDB.uid()                      // client-generated push key (string)
SSDB.mode                       // 'firebase' | 'demo'
```

Auth (same object in both modes):

```js
SSDB.auth.currentUser()         // -> {uid, email, name, role:'admin'|'student'|'parent', refId} | null
SSDB.auth.signIn(email, pw)     // -> user (throws Error('Invalid email or password') on fail)
SSDB.auth.signOut()
SSDB.auth.onChange(cb)          // cb(user|null) immediately + on change; returns unsub
SSDB.auth.createUser(email, pw) // -> {uid}  (admin creating accounts; secondary app in firebase mode so admin session survives)
SSDB.auth.updatePassword(newPw)
```

`refId` links account → record: student account `refId` = students key; parent account `refId` = parents key.

## 3. SS helpers (ssice.js) — use these, don't reinvent

```js
SS.esc(str)                     // HTML-escape — ALWAYS use when injecting user data
SS.toast(message, type='success'|'error'|'info'|'warn')
SS.confirm(message, title)      // -> Promise<bool> custom modal (never use window.confirm)
SS.modal({title, body, size, actions:[{label, cls, onClick, close}]}) // -> {close()}
SS.closeModal()
SS.qs(name)                     // query param
SS.money(n)                     // '₹12,500'
SS.dateFmt(iso)                 // '12 Jan 2025'
SS.dateTimeFmt(iso)
SS.today()                      // 'YYYY-MM-DD'
SS.monthKey(date)               // '2025-01'
SS.grade(pct)                   // 'A+','A','B+','B','C','D','F' (>=90,80,70,60,50,40,else)
SS.serializeForm(formEl)        // -> object from named inputs (strings, trimmed)
SS.fillForm(formEl, obj)
SS.statusBadge(status)          // badge HTML for known statuses
SS.avatar(name, size)           // initials avatar HTML
SS.empty(icon, msg)             // empty-state HTML
SS.skeletonRows(n, cols)        // loading skeleton HTML
SS.download(filename, text)     // client CSV/JSON download
SS.toCSV(rows, headers)         // -> csv string; rows=[{...}], headers=[{key,label}]
SS.debounce(fn, ms)
SS.requireRole(roles, loginPath) // guard; redirects if not authorized; resolves user
SS.pageReady(fn)                // run fn after DOM ready
SS.el(tag, cls, html)
```

## 4. Data schemas (Realtime Database) — follow EXACTLY

Single-object node: `settings`.

```
settings: { name, shortName:'SSICE', tagline, address, phone, email, website,
            mapQuery, about, admissionOpen:bool, sessionYear:'2025-26', passingPercent:33 }

courses/{id}: { code:'ADCA', name:'Advanced Diploma in Computer Applications',
                durationMonths:12, fees:8000, category:'Diploma', popular:bool, active:bool,
                description, syllabus:'Module 1\nModule 2\n...' (newline-separated STRING),
                subjects:'Fundamentals, MS Office, ...' (comma STRING), createdAt }

batches/{id}: { name:'ADCA Morning 2025', courseId, startDate, timing:'09:00 AM - 11:00 AM',
                capacity:30, active:bool, createdAt }

subjects/{id}: { courseId, name, code, maxMarks:100, passingMarks:33 }

students/{id}: { admissionNo:'SSICE-2025-001', rollNo:'ADCA-001', registrationNo:'REG-2025-001',
                 firstName, lastName, fatherName, motherName, dob, gender:'Male'|'Female',
                 email, phone, address, city:'Kasganj', state:'Uttar Pradesh', pin:'207403',
                 courseId, batchId, admissionDate, session:'2025-26',
                 status:'active'|'inactive'|'completed', photo:'' (dataURL ok, else ''),
                 parentId:'', createdAt }
  // fullName = firstName + ' ' + lastName; compute in UI. NEVER store arrays — always objects/strings/numbers.

parents/{id}: { name, phone, email, occupation, address, studentIds:{studentId:true}, createdAt }

faculty/{id}: { name, designation, qualification, specialization, email, phone,
                joinDate, active:bool, createdAt }

notices/{id}: { title, content, audience:'public'|'students'|'parents'|'all', date:'YYYY-MM-DD',
                pinned:bool, active:bool, createdAt }

attendance/{studentId}/{date 'YYYY-MM-DD'}: { status:'present'|'absent'|'late'|'leave', batchId, markedAt }

fees/{id}: { studentId, admissionNo, studentName, courseId, courseName, totalFees:num,
             paidAmount:num, status:'unpaid'|'partial'|'paid', createdAt }
             // paidAmount denormalized; recompute = sum(feePayments where studentId)
feePayments/{id}: { studentId, receiptNo:'RCPT-2025-001', amount:num, mode:'cash'|'upi'|'bank'|'cheque',
                    transactionId, date, collectedBy, remarks, createdAt }

admissions/{id}: { applicationNo:'APP-2025-001', name, fatherName, dob, gender, email, phone,
                   address, courseId, message, status:'pending'|'approved'|'rejected'|'enrolled', createdAt }

exams/{id}: { name:'Final Exam 2025', courseId, batchId, type:'theory'|'practical'|'internal'|'final'|'online',
              date, session, status:'upcoming'|'completed'|'published', createdAt }

examSubjects/{examId}/{subjectId}: { name, maxMarks:100, passingMarks:33 }  // exam's subject config
marks/{examId}/{studentId}/{subjectId}: number (obtained)

results/{id}: { examId, examName, studentId, studentName, fatherName, rollNo, registrationNo,
                courseId, courseName,
                subjectMarks:{ subjectId:{ name, obtained:num, max:num } },   // OBJECT not array
                totalMarks:num, obtainedMarks:num, percentage:num, grade:'A',
                status:'pass'|'fail', declaredAt, published:bool }
                // result-verification queries by rollNo / registrationNo

marksheets/{id}: { marksheetNo:'MS-2025-001', studentId, examId, studentName, fatherName,
                   courseId, courseName, issueDate, createdAt }

certificates/{id}: { certNo:'CERT-2025-001', studentId, studentName, fatherName, courseId,
                     courseName, completionDate, grade, issueDate, createdAt }

studyMaterials/{id}: { title, description, courseId:'all'|courseId,
                       type:'pdf'|'notes'|'assignment'|'image'|'video'|'question-paper'|'syllabus',
                       url:'' (external link), fileData:'' (small dataURL), fileName, size:num,
                       uploadedBy, createdAt }

mcqQuestions/{id}: { courseId, subject:'', question, options:{a,b,c,d}, correct:'a',
                     marks:1, negative:0, active:bool }
onlineExams/{id}: { title, courseId, durationMin:15, questionCount:10, negativeMarking:bool,
                    active:bool, createdAt }
onlineAttempts/{id}: { examId, examTitle, studentId, studentName, score, total, correct,
                       wrong, negativeApplied, answers:{questionId:'a'}, submittedAt }

contactMessages/{id}: { name, email, phone, subject, message, read:bool, createdAt }
gallery/{id}: { title, category:'Campus'|'Lab'|'Events'|'Classroom', imagePath:'assets/img/campus-1.jpg' }
testimonials/{id}: { name, course, message, rating:5, active:bool, order:num }
users/{uid}: { role:'admin'|'student'|'parent', name, email, refId, createdAt }
counters/{name}: number   // students, admissions, receipts, certificates, marksheets, applications
auditLogs/{id}: { actor, role, action, detail, at }
```

## 4b. publicResults mirror (CRITICAL for verification)

When an admin PUBLISHES a result, write BOTH `results/{id}` AND `publicResults/{id}` (public read mirror, no private fields):

```
publicResults/{id}: { examId, examName, studentName, fatherName, rollNo, registrationNo,
                      courseId, courseName, subjectMarks:{sid:{name,obtained,max}},
                      totalMarks, obtainedMarks, percentage, grade, status:'pass'|'fail',
                      declaredAt, published:true }
```

- Public `results.html` and `result-verification.html` read **publicResults only** (never `results`).
- Verification: `SSDB.list('publicResults')` → filter by `rollNo` or `registrationNo` match (case-insensitive trim); optional DOB check only if student record needs it — public mirror has no DOB, so skip.
- Un-publish = remove from publicResults.

## 4c. Print views (shared by admin/student/parent)

`print/marksheet.html?rid={resultId}` (or `&ms={marksheetId}`) · `print/certificate.html?cid={certId}` ·
`print/receipt.html?pid={paymentId}` · `print/id-card.html?sid={studentId}`.
Guards: admin → any; student → only own (refId match); parent → only linked children. Use `.print-doc` markup from print.css, `SS`+`SSDB` via `../assets/`, a `no-print` toolbar (Back + Print buttons calling `window.print()`). "Download PDF" = window.print() (browser saves as PDF).

## 5. Auth + routing model

- Login pages: `admin/login.html`, `student/login.html`, `parent/login.html` (+ public hub `login.html`).
- After sign-in → read `user.role` → redirect to `dashboard.html` relative to that login page. Honor `?next=` param.
- Guards: admin pages `SS.requireRole(['admin'], 'login.html')`; student `SS.requireRole(['student'], 'login.html')`; parent `SS.requireRole(['parent'], 'login.html')`.
- Students may only read their own records: filter `list()` results client-side by `refId`/`studentId`.
- Admin creating accounts: `SSDB.auth.createUser(email, pw)` then `SSDB.set('users/'+uid, {role, name, email, refId})` then write the students/parents record.
- Demo credentials (helper chips on every login page):
  Admin `admin@ssice.in / admin123` · Student `student@ssice.in / student123` · Parent `parent@ssice.in / parent123`

## 6. Design system (purple futuristic) — CSS cheat sheet

Colors: `--primary:#6C3BFF --secondary:#32106B --accent:#A855F7 --bg:#F8F7FF --dark:#100A20`.
Dark mode via `<html data-theme="dark">` toggle (persisted in localStorage `ssice-theme`).

Common classes (in `assets/css/style.css`):
- Layout: `.container` (1200px), `.section` (padding 80px 0), `.section-head` (kicker+h2+p), `.grid-2/.grid-3/.grid-4` (responsive), `.flex .between .center .gap-2`, `.mt-1..mt-6`, `.mb-1..mb-6`
- Cards: `.card` (white, radius 16, shadow), `.glass-card` (glassmorphism), `.stat-card` (icon + value + label)
- Buttons: `.btn` base; `.btn-primary` (gradient glow), `.btn-outline`, `.btn-ghost`, `.btn-danger`, `.btn-sm`, `.btn-icon`, `.btn-block`
- Forms: `.form-group > label + .input/.select/.textarea`, `.form-grid` (responsive 2-col), `.form-row`, `.required`, `.form-hint`
- Table: `.table-wrap` (scroll container) > `table.data-table` (sticky th, zebra, hover); `.table-actions`
- Badges: `.badge` + `.badge-success .badge-warn .badge-danger .badge-info .badge-muted`
- Chips: `.chip` (pills), `.chip.active`
- Nav (public): `.site-header .nav-links .nav-link .nav-cta .mobile-toggle .mobile-menu`
- Hero: `.hero .hero-content .hero-badge .hero-title .hero-sub .hero-actions .hero-stats .floating-shape`
- Footer: `.site-footer .footer-grid .footer-col .footer-bottom`
- Misc: `.whatsapp-float`, `.toast-stack`, `.modal-overlay .modal .modal-head .modal-body .modal-foot`, `.toast`, `.skeleton`, `.spinner`, `.empty-state`, `.progress > .progress-bar`, `.tabs > .tab`, `.search-bar`, `.toolbar`, `.page-head`, `.kpi`, `.timeline`, `.counter`

Admin chrome (in `assets/css/admin.css`, built by `admin.js`):
- `.sidebar-layout` (fixed sidebar 260px + fluid main) / `.sidebar .sidebar-logo .menu-group .menu-label .menu-link(.active) .sidebar-foot`
- `.main-area > .topbar (page title, theme toggle, user dropdown, logout) + .page-content`
- `.data-card` (white panel wrapping tables/tools), `.filter-row`

Print views: `assets/css/print.css` + `.print-page .print-doc .print-head .print-table .print-sign .no-print` classes.

## 7. Page skeleton patterns (COPY THESE EXACTLY)

Public page (depth 0 → `assets/`):

```html
<!DOCTYPE html>
<html lang="en" data-theme="light">
<head>
<meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>Page Title | SSICE Institute</title>
<meta name="description" content="...">
<link rel="icon" type="image/svg+xml" href="assets/img/logo.svg">
<link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.5.2/css/all.min.css">
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Poppins:wght@400;500;600;700;800&family=Inter:wght@400;500;600;700&display=swap">
<link rel="stylesheet" href="https://unpkg.com/aos@2.3.4/dist/aos.css">
<link rel="stylesheet" href="assets/css/style.css">
</head>
<body>
<header class="site-header" id="siteHeader"></header>   <!-- main.js renders navbar into #siteHeader -->
<main>
  <!-- content: .section, .container, data-aos="fade-up" -->
</main>
<footer class="site-footer" id="siteFooter"></footer>   <!-- main.js renders footer -->
<a class="whatsapp-float" href="https://wa.me/917983376963" target="_blank" rel="noopener" aria-label="WhatsApp"><i class="fa-brands fa-whatsapp"></i></a>
<script src="https://unpkg.com/aos@2.3.4/dist/aos.js"></script>
[firebase scripts 1-7 from section 1 — with assets/ paths]
<script src="assets/js/main.js"></script>
<script> /* page logic */ </script>
</body></html>
```

Dashboard page (depth 1 → `../assets/`):

```html
<!DOCTYPE html>
<html lang="en" data-theme="light">
<head>
<meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>Students | SSICE Admin</title>
<link rel="icon" type="image/svg+xml" href="../assets/img/logo.svg">
<link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.5.2/css/all.min.css">
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Poppins:wght@400;500;600;700;800&family=Inter:wght@400;500;600;700&display=swap">
<link rel="stylesheet" href="../assets/css/style.css">
<link rel="stylesheet" href="../assets/css/admin.css">
</head>
<body data-page="students">   <!-- data-page = filename without .html; drives sidebar active state -->
<div class="sidebar-layout">
  <aside class="sidebar" id="sidebar"></aside>            <!-- portal js builds it -->
  <div class="main-area">
    <header class="topbar" id="topbar"></header>          <!-- portal js builds it -->
    <main class="page-content" id="pageContent">
      <!-- page content -->
    </main>
  </div>
</div>
<div id="modal-root"></div>
[firebase scripts 1-7 with ../assets/ paths]
<script src="../assets/js/admin.js"></script>   <!-- or student.js / parent.js -->
[chart.js if needed]
<script> /* page logic */ </script>
</body></html>
```

Rules for page logic:
- Wrap in `SS.pageReady(async () => { const user = await SS.requireRole(...); ... })`.
- Load data with `SSDB.list(...)` / `SSDB.get(...)`; render with template literals + `SS.esc` on every user value.
- Every create/update/delete: `SSDB.push/update/set/remove` + `SS.toast(...)` + audit log via `SSDB.push('auditLogs', {actor:user.name, role:user.role, action:'create student', detail:name, at:new Date().toISOString()})` (admin only, best-effort).
- Loading: render `SS.skeletonRows()` first; empty: `SS.empty('fa-users', 'No students found')`.
- Tables sit in `.table-wrap` (CSS handles scroll + sticky header).
- All buttons functional. Every filter/search/CSV export works.
- Money as plain numbers in DB; format with `SS.money()` for display.
- Dates stored 'YYYY-MM-DD'; timestamps `createdAt: new Date().toISOString()`.

## 8. Institute facts (use everywhere)

- Name: S.S. Institute of Computer Education · Short: SSICE · Site: ssice.in
- Tagline: Grow Your Career With Technology.
- Address: Near Vivan International School, Mandawali Chauraha, District Kasganj, Uttar Pradesh – 207403
- Phone: +91 7983376963 · Email: office.ssice@gmail.com
- Google Maps embed: `https://www.google.com/maps?q=Mandawali+Chauraha+Kasganj+Uttar+Pradesh+207403&output=embed`
- Hero H1: BUILD YOUR DIGITAL FUTURE WITH PROFESSIONAL COMPUTER EDUCATION. Sub: Start Your Journey Towards a Successful Digital Career With SSICE.
- Buttons: Apply Now (→ admission.html), Explore Courses (→ courses.html), Student Login (→ student/login.html)
- WhatsApp: https://wa.me/917983376963
- Initial 9 courses: ADCA(12m, ₹8000), DCA(6m, ₹5000), DOAP(12m, ₹8500), DIT(12m, ₹9000), CCC(3m, ₹2500), Tally Prime With GST(6m, ₹6000), Advanced Excel(3m, ₹3000), Hindi & English Typing(3m, ₹2000), O Level(18m, ₹12000)

## 9. Assets

- `assets/img/logo.svg` — SS monogram purple gradient logo (exists).
- Photos exist or will exist: `hero.jpg`, `about.jpg`, `campus-1.jpg` … `campus-6.jpg`. Reference only these paths; every `<img>` gets `onerror="this.style.display='none'"` or sits on a gradient fallback container so pages still look fine.
- Do NOT reference any other image path. Do NOT hotlink external images.

## 10. Deliverable rules for every agent

- Complete, production-quality files. No TODOs, no lorem gibberish, no dead buttons.
- Indian context (₹, DD-MM-YYYY display, realistic names like Aman Kumar, Priya Singh).
- Mobile-first responsive. Touch targets ≥44px. aria-labels on icon buttons. Semantic tags.
- Shared UI comes from ssice.js/admin.js/main.js — do not duplicate navbar/sidebar markup by hand.
- Do not add new JS files; page logic lives in the inline `<script>` of that page.
- Do not modify shared files (style.css, ssice.js, demo-data.js, etc.) — if something is missing, implement locally with existing classes.
