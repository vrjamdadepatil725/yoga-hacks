# Deploy Daily Asana

Everything below needs YOUR accounts. Steps are in order; each takes minutes.

## 1. Host the web app (free)
Option A, Firebase Hosting: `npm i -g firebase-tools && firebase login && firebase init hosting` (public dir `dist`, no SPA rewrite), then `python3 build.py && firebase deploy`.
Option B, GitHub Pages: repo Settings > Pages > Source: GitHub Actions. The included workflow `.github/workflows/pages.yml` deploys on every push to `main`.
Option C, Netlify/Cloudflare Pages: drag the `dist` folder (run `python3 build.py` first).
The site must be served over HTTPS.

## 2. Turn on real Google sign-in and cloud save (Firebase)
1. console.firebase.google.com > Add project.
2. Build > Authentication > Get started > Sign-in method > Google > Enable.
3. Authentication > Settings > Authorized domains: add your site domain.
4. Build > Firestore Database > Create (production mode). Paste `firestore.rules` into Rules and Publish.
5. Project settings > Your apps > Web app (</>) > copy the config.
6. Put it in `dist/config.js` (or `src/config.js`) as `firebase: {apiKey, authDomain, projectId, appId}`, and set `supportEmail` and `company`. Redeploy.
The Google button then appears in onboarding. Not tested against a live Firebase project from my side: test sign-in, sign-out and delete on your site before launch.

## 3. Android app for Play Store (wraps the web app)
1. Pay the one-time Google Play developer fee ($25), create the app in Play Console.
2. `npm i -g @bubblewrap/cli`, copy `deploy/twa-manifest.json`, fill domain and package id, then `bubblewrap init --manifest https://YOUR-SITE/manifest.json` and `bubblewrap build`. Upload the `.aab`.
3. In Play Console > App signing, copy the SHA-256 fingerprint into `deploy/assetlinks.json` and host it at `https://YOUR-SITE/.well-known/assetlinks.json`.
4. Fill the listing from `store/listing.md`, add privacy policy URL `https://YOUR-SITE/privacy.html`, complete Data safety and Content rating, run a closed test (Play requires testers before production for new personal accounts).

## 4. Real payments (not built yet)
Subscribe/cancel in the app are demo buttons. For Play Store billing use Google Play Billing: for a web wrapper this means the Digital Goods API with a trusted web activity, or rebuild as a Flutter app with RevenueCat. Create three monthly subscriptions in Play Console (Basic, Medium, Advance) with regional prices. Server-side receipt checking needs Firebase Functions. Tell me when you have the Play Console set up and I will build this.

## 5. Before real users
- Replace the legal text placeholders and have a lawyer review `privacy.html` and `terms.html`.
- Have a certified yoga therapist (and ideally a doctor) review the condition rules in `src/engine.js`.
- Replace `support@example.com`.

## 6. Trainer accounts (new)
1. Publish the updated rules: Firebase console > Firestore Database > Rules > paste `firestore.rules` > Publish. (Needed for trainer profiles and videos.)
2. A trainer signs up in the app (I am a yoga trainer) and adds videos. Their profile is hidden from students until you approve it.
3. To approve: Firebase console > Firestore Database > Data > `instructors` > the trainer's document > Add field `approved` (type boolean) = `true`. Set it back to `false` to hide a trainer.
4. Videos are links to YouTube, Vimeo or Google Drive (no video storage cost). Check a trainer's videos before approving.
5. Payments to trainers, bookings and ratings are not built yet.

## 7. Daily reminders
The app asks for the user's yoga time. The "Add alarm to phone calendar" button saves a daily repeating calendar event with an alarm, which rings even when the app is closed. In-app notifications only work while the app is open. True background push needs Firebase Cloud Messaging and a small server function (not built yet), or the Android wrapper.
