# Source Map (`src/`)

This directory is the prepared home for a future conventional source layout.
It is **documentation only today**: no runtime file has been moved, renamed, or
loaded from here. That is deliberate. The live site references current paths
from `index.html`, dynamic loaders, cache/version guards, and encoded bundles;
moving files without a separately tested migration could break loading.

## Current runtime map

| Future area | Current location | Notes |
|---|---|---|
| App entry / shell | `index.html`, `styles.css` | Entry, splash/version guard, shell markup |
| Core runtime | `js/s.js`, `js/app.js`, `js/module-registry.js` | Boot, module registration, shared runtime |
| Encoded bundles | `js/bundle.dat`, `js/p.dat`, `js/admin.dat`, `js/lab.dat`, `js/viva.dat` | Do not rename/move without loader and cache migration |
| Admin | `js/admin-*.js`, `js/delete-pin-fix.js`, `js/quota-*.js` | Admin-only controls and quota/data-load safeguards |
| Study features | `js/roadmap.js`, `js/voice-search.js`, study/flashcard/syllabus modules in `js/` | Many feature modules are inside encoded bundles |
| Games | `js/game-section.js`, `js/campaign-games.js`, `js/admin-game-control.js` | Game UI/campaigns and admin controls |
| Branding | `js/logo-anim.js`, `js/logo-guard.js`, root SVG/splash files | Splash, logo, favicon/PWA assets |
| Server API | `api/` | Deployed separately; environment secrets stay outside Git |
| Firebase | `firebase.json`, `.firebaserc`, `firestore.rules` | Hosting and data-access rules |
| Static data | root `*.json` files | Public/static metadata only; private content stays backend-side |

## Safe migration order

1. Add build tooling and tests without changing deployed paths.
2. Move one leaf module at a time in staging, updating every reference.
3. Verify cold load, old-cache load, login, reading, admin entry, and version
   guard after each module.
4. Keep a rollback commit/branch for every batch.
5. Move encoded bundles and entry files last, only with loader/cache proof.

Until those steps are done, new documentation belongs here, while runtime code
stays at its proven paths.
