# TAG TAKAL V1 — PWA prototype

This is a mobile-first proof of concept for TAG TAKAL.

## Files
- `index.html` — app structure
- `style.css` — mobile-first visual design
- `app.js` — demo interactions and English/Pashto/Urdu text
- `manifest.webmanifest` — installable PWA metadata
- `sw.js` — basic offline cache

## Important limitations
This version stores requests and rider registrations in the browser's local storage on one device only. It does not sync between different phones. The admin screen has no authentication. Do not use it for real customer personal data or live operations.

No real-time GPS, payment processing, automated dispatch, backend, or production security is included. Passenger rides must not be launched until applicable permissions, insurance, and safety requirements are confirmed.

## Preview
Open `index.html` in a browser for a basic local preview. PWA installation and service-worker features require HTTPS hosting (or localhost).

## Next development stage
Connect a secure shared backend (for example, Supabase or Firebase after checking current free-tier limits), add authentication and role-based access, then test with dummy data.
