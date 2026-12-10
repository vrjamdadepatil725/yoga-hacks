# Daily Asana (demo)

Lightweight, offline-capable yoga web app (PWA). No frameworks, about 52 KB.

- `src/engine.js` routine engine with condition-safe pose rules (placeholders: needs yoga-therapist review)
- `src/app.js`, `src/style.css` UI
- `build.py` builds `dist/` (index.html, manifest, service worker, icons)
- `tests/engine.test.js` safety tests (`node tests/engine.test.js`)
- `tests/e2e.py` browser test (Playwright)

Run: `python3 build.py && python3 -m http.server 8000 -d dist`

Demo only: no real Google login, payments or backend yet.

Live site: https://vrjamdadepatil725.github.io/yoga-hacks/
