/* ═══════════════════════════════════════════════════════════════
   SSICE — FIREBASE CONFIGURATION  (LIVE)
   ═══════════════════════════════════════════════════════════════
   This site is connected to the same Firebase project that the
   old Practice Zone website (S.S. Quiz Orbit) uses.

   IMPORTANT — data separation:
   SSICE keeps ALL its data under the "ssice/" node of the same
   Realtime Database (ssice/users, ssice/students, ssice/courses…).
   The old website's nodes (users, quizzes, results, progress,
   typing_tests) are NEVER touched — the old website keeps working
   exactly as before. Old student / exam / result data is copied
   into the ssice tree with Admin → Settings → Backup & Restore →
   "Import Old Website Data".

   Realtime: every page uses live listeners (SSDB.onValue), so any
   change from any device appears on all other devices instantly.

   Requirements already satisfied in this Firebase project:
   1. Authentication → Sign-in method → Email/Password: ENABLED.
   2. Realtime Database rules: open (see database.rules.json for a
      hardened version you can paste later).
   ═══════════════════════════════════════════════════════════════ */
window.SSICE_FIREBASE_CONFIG = {
  apiKey: "AIzaSyDNSM2DgTPdicvSdo2YZg7zwJwh1m9P9nY",
  authDomain: "ssquizorbit.firebaseapp.com",
  databaseURL: "https://ssquizorbit-default-rtdb.firebaseio.com",
  projectId: "ssquizorbit",
  storageBucket: "ssquizorbit.firebasestorage.app",
  messagingSenderId: "224036105262",
  appId: "1:224036105262:web:c6daddc9e8f0e4c8fc83bf"
};
