# Turing IT Job Solution — Main Site

Production web application. Access is behind login; question/content data is
loaded from the backend after sign-in and must not be committed here.

## Run locally

Serve this directory with any static file server, for example:

```bash
python3 -m http.server 8000
```

Then open `http://localhost:8000/`. Backend-backed features require the
project's configured services and an authorized account.

## Repository layout

- `index.html` — production entry point and version guard.
- `js/` — current runtime JavaScript, encoded bundles (`.dat`), and `ver.txt`.
- `api/` — server-side API functions deployed separately.
- `firebase.json`, `.firebaserc`, `firestore.rules` — Firebase hosting/rules config.
- `manifest.webmanifest`, icons, splash files — PWA and branding assets.
- `src/README.md` — source-module map and the safe, staged migration plan.

## Deploy

Changes are tested in the staging repository first. Promote only an explicitly
approved, exact scope to this repository, keep a rollback point, batch commits,
and verify the deployed version marker afterwards. A commit to this repository
can trigger production deployment.

## Safety rules

- Never commit passwords, API keys, service-account files, OTP/PIN values, or
  private question data.
- Do not move or rename runtime files casually: HTML, loaders, caches, service
  configuration, and encoded bundles refer to current paths.
- Keep user/admin code boundaries intact and audit background reads/writes
  before changing polling, listeners, heartbeat, or data loading.
- `src/` is currently documentation/mapping only; runtime code still loads from
  its existing paths, so adding it does not change site behaviour.
