# SSICE — Professional Institute Management System

**S.S. Institute of Computer Education** · Near Vivan International School, Mandawali Chauraha, Dist. Kasganj, U.P. – 207403
📞 +91 79833 76963 · ✉ office.ssice@gmail.com · 🌐 ssice.in

> **Grow Your Career With Technology.**

A complete, production-ready Institute Management System built with **pure HTML5 + CSS3 + Vanilla JavaScript + Firebase (Authentication + Realtime Database)**. No PHP, no server code, no build step — deploy on ANY static hosting and manage the whole institute from the browser.

## ✨ Highlights

- **Premium futuristic purple UI** — glassmorphism, gradients, glowing buttons, dark mode
- **Public website** — hero, courses, faculty, gallery, notices, results, online admission, contact + maps, WhatsApp float
- **Public result & certificate verification** — by roll number / registration number
- **Admin panel (18+ modules)** — students, admissions, courses, batches, attendance, fees, exams, marks entry, results publishing, marksheets, certificates, study material, notices, faculty, parents, online MCQ exams, reports, settings, JSON backup/restore, audit logs
- **Student portal** — profile, course, attendance %, fees + receipts, online MCQ exams with timer & auto-evaluation, results, marksheets, certificates, study material, notices
- **Parent portal** — linked children's profile, attendance, fees, results, notices (read-only)
- **Real database** — everything saved in Firebase Realtime Database; charts built from live data
- **Demo Mode** — with zero configuration the site runs on an offline sample database (localStorage) so you can test every feature instantly

## 📁 Structure

```
index.html                 ← Homepage (public website)
about / courses / course-details / admission / faculty / gallery /
notices / results / result-verification / contact / login / 404
admin/                     ← Admin panel (login, dashboard, students, admissions, courses, batches,
                             attendance, fees, exams, results, marksheets, certificates,
                             study-material, notices, faculty, parents, online-exams, reports, settings, setup)
student/                   ← Student portal (dashboard, profile, courses, attendance, fees,
                             exams, results, marksheets, certificates, study-material, notices)
parent/                    ← Parent portal (dashboard, child-profile, attendance, fees, results, notices)
print/                     ← Print/PDF views (marksheet, certificate, receipt, ID card)
assets/                    ← css (style, admin, print) · js (firebase, ssice core, demo data) · img
database.rules.json        ← Firebase Realtime Database security rules
firebase.json              ← Firebase Hosting config
FIREBASE-SETUP.md          ← ⭐ Step-by-step setup guide (Hinglish)
```

## 🚀 Quick Start

1. **Test instantly (Demo Mode):** open `index.html` — everything works offline with sample data.
   Demo logins → Admin `admin@ssice.in / admin123` · Student `student@ssice.in / student123` · Parent `parent@ssice.in / parent123`
2. **Go live:** follow **FIREBASE-SETUP.md** — paste your Firebase config in `assets/js/firebase-config.js`, enable Email/Password auth, create Realtime Database, paste `database.rules.json`, create your first admin at `admin/setup.html`.
3. **Deploy:** Firebase Hosting (`firebase deploy`) or upload the folder to any static host (cPanel, Netlify, GitHub Pages).

## 🛠 Tech Stack

| Layer | Technology |
|---|---|
| Frontend | HTML5, CSS3, Vanilla JavaScript (ES2020), Poppins/Inter, Font Awesome 6, AOS, GSAP, Chart.js |
| Backend | Firebase Authentication (email/password, per-role accounts) |
| Database | Firebase Realtime Database (JSON tree, realtime sync, security rules) |
| PDF/Print | Browser print-to-PDF via dedicated print views |
| Hosting | Firebase Hosting / any static hosting |

## 🔐 Security

- Role-based access enforced by **database security rules** (admin/student/parent/public)
- Students see only their own records; parents only their linked children
- Passwords handled by Firebase Auth (never stored in the database)
- Published results exposed only through a sanitized public mirror
- Client-side HTML escaping on every rendered value (XSS-safe rendering)

## 📄 License

Built for S.S. Institute of Computer Education (SSICE), Kasganj. Free to use and modify for the institute.
