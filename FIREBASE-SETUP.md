# 🔥 SSICE — Firebase Setup Guide (Hinglish + English)

> ## ✅ ALREADY CONNECTED — is build me kuch karne ki zaroorat NAHI
> Ye website **already live Firebase** pe connected hai (project: `ssquizorbit` — wahi jo purani
> Practice Zone website use karti thi). Config `assets/js/firebase-config.js` me daala ja chuka hai.
>
> **Data separation:** SSICE ka saara data is database ke `ssice/` node me rehta hai
> (`ssice/users`, `ssice/students`, `ssice/courses`, `ssice/mcqQuestions`…). Purani website ke
> nodes (`users`, `quizzes`, `results`, `progress`, `typing_tests`) **untouched** hain — purani
> website waise hi chalti rahegi.
>
> **Purana student/exam data import karna?** Admin → Settings → Backup & Restore →
> **"Import Old Website Data"** button dabao — students (+login accounts), 22 online exams,
> ~2100 MCQ questions aur saare old results ek click me SSICE me copy ho jayenge.
>
> **Super Admin login:** pehli baar `admin/setup.html` kholkar apna admin account banao
> (recommended: `admin@ssice.in` / apna strong password). Ye account Firebase Auth me banega.
>
> Neeche ke steps sirf tab follow karo jab NAYA Firebase project use karna ho.

Ye system **Firebase Authentication + Firebase Realtime Database** pe chalta hai.
Jab tak aap apna Firebase config nahi lagate, site **DEMO MODE** me chalti hai (offline data — poora system test kar sakte ho).

Config lagane ke baad sab kuch **real database** me save hoga. 👇

---

## STEP 1 — Firebase Project Banao (5 min)

1. Browser me kholo: **https://console.firebase.google.com**
2. Google account se login karo.
3. **"Add project"** / **"Create a project"** pe click karo.
4. Project name: `ssice` (ya jo chaho) → Continue.
5. Google Analytics **optional** hai — Disable kar sakte ho → Create project.

## STEP 2 — Web App Register Karo

1. Project dashboard pe **`</>`** (Web) icon pe click karo.
2. App nickname: `SSICE Website` → **Register app** (Firebase Hosting ko abhi tick karne ki zaroorat nahi).
3. Jo `firebaseConfig` code dikhe usme se ye values copy karo:
   - `apiKey`, `authDomain`, `databaseURL`, `projectId`, `storageBucket`, `messagingSenderId`, `appId`
4. Ab is project folder me file kholo: **`assets/js/firebase-config.js`**
5. `PASTE_...` wali jagah apni values paste karo aur file save karo. Bas! Ab site Firebase pe chalegi.

> ⚠️ **databaseURL** important hai. Agar config me nahi dikhe to: Firebase Console → **Realtime Database** banao (Step 4) → wahan se URL copy karo. Format: `https://YOUR-PROJECT-default-rtdb.firebaseio.com`

## STEP 3 — Authentication Enable Karo

1. Console me left menu → **Build → Authentication** → **Get started**.
2. Tab **Sign-in method** → **Email/Password** → Enable → Save.

## STEP 4 — Realtime Database Banao

1. Left menu → **Build → Realtime Database** → **Create Database**.
2. Location: **Asia (Mumbai / Singapore)** choose karo.
3. Security rules: **"Start in locked mode"** choose karo → Enable.

## STEP 5 — Security Rules Paste Karo

1. Realtime Database page → **Rules** tab kholo.
2. Is project me di gayi file **`database.rules.json`** ka pura content copy karke wahan paste karo.
3. **Publish** button dabao. ✅

Ye rules ensure karte hain:
- **Admin** → sab kuch kar sakta hai
- **Student** → sirf apna record dekh sakta hai
- **Parent** → sirf apne bachhon ka record dekh sakta hai
- **Public** → sirf courses, notices, faculty, gallery aur **published results** dekh sakta hai

## STEP 6 — Pehla Admin Account Banao (ONE TIME)

1. Website kholo: **`admin/setup.html`**
2. Apna **admin name, email aur password** dalo (ye email + password aage login ke liye use hoga).
3. **"Create First Admin"** dabao.
4. Optional: **"Seed Sample Data"** button se courses/notices/sample students ek click me aa jayenge (recommend: pehli baar karke dekho).
5. Done! Ab **admin/login.html** se login karo. 🔐

> Zaroori: `setup.html` kaam hone ke baad us link share mat karo — ye sirf first admin banane ke liye hai. (Chaho to file delete bhi kar sakte ho.)

## STEP 7 — Website Online Deploy Karo (choose any)

### Option A — Firebase Hosting (best, free)
```bash
npm install -g firebase-tools
firebase login
firebase init hosting      # existing directory -> ./ ; public directory -> . ; single-page app -> NO
firebase deploy
```
Deploy hone ke baad URL milega: `https://YOUR-PROJECT.web.app`
Apna **ssice.in domain** bhi jod sakte ho: Console → Hosting → Add custom domain (A-record/CNAME hosting ke settings me milenge).

### Option B — Koi bhi static hosting (cPanel / Hostinger / Netlify / GitHub Pages)
Ye pura project sirf static files ka hai — bas **pura folder** public_html (ya hosting ke file manager) me upload kar do. PHP ki zaroorat NahiN hai. Netlify/GitHub Pages pe folder drag-drop karte hi site live.

---

## Accounts System (kaun kya kar sakta hai)

| Role | Banata hai | Login |
|------|-----------|-------|
| **Admin** | setup.html (first) / Admin Panel → Settings | admin/login.html |
| **Student** | Admin Panel → Students → Add (email + auto password) | student/login.html |
| **Parent** | Admin Panel → Parents → Add (link children) | parent/login.html |

Admin naya student banata hai to uska **login email** aur password admin khud set karta hai — student ko de dena. Student login karke apna **profile, attendance, fees, results, marksheet, certificate, study material** dekh sakta hai.

## Backup / Restore

Admin Panel → **Settings → Database Backup**:
- **Download JSON Backup** — pura database file me save
- **Restore** — usi file ko wapas upload karke data recover

## Common Problems

| Problem | Fix |
|---|---|
| "permission denied" error after login | database.rules.json properly paste + Publish kiya? |
| Login works but data not saving | databaseURL sahi hai? Realtime Database banaya? |
| Site still in demo mode | firebase-config.js me `PASTE_...` replace hua? File save + refresh (hard refresh Ctrl+Shift+R) |
| Password change | Student: profile page. Admin: Settings page. (Firebase Auth me hi store hota hai) |

## Security Notes

- Passwords Firebase Auth me securely store hote hain (kisi ko dikhte nahi).
- Database rules se har role limited hai — student/parent kisi aur ka data nahi dekh sakta.
- Private data (phone, address, fees) public pages pe kabhi nahi jata — published results ka ek **safe mirror** (`publicResults`) hi public hota hai.
