# The December Club — v34.3 secure hosting (local candidate)
## IMPORTANT
Do not publish with GitHub Pages or with a static-only Cloudflare deployment. This update must run as a Cloudflare Worker with `assets.run_worker_first: true`. Keep the GitHub repository **Private**.
The existing v34.2 student repo is the base. Extract this ZIP, copy its contents (including the day03 folder and the hidden .gitignore) into the existing repo root, and accept replacing the matching files. Do not replace any other folders. The teacher index is NOT included.
Commit locally and push to the private repo. Do not deploy before the Worker settings have been confirmed.
## Worker build
- Worker name: december-club
- Root directory: repository root
- Build command: npm run build
- Deploy command: npx wrangler deploy
- Runtime secret: SESSION_SECRET (at least 32 cryptographically random characters; never commit it). In Worker Settings > Variables and Secrets, use Secret, not a plain variable. The Worker denies private assets if missing.
- Preview URLs disabled. Never use a separate static Pages deployment of dist/.
## Behavior and limits
- The first screen and gate are public and contain only the welcome/login markup, fonts, welcome music/video and images. Public music/images are inherently downloadable. All other site requests are routed through the Worker.
- Existing 64-hex personal codes are checked by the existing Apps Script v1.2.1 login action. No spreadsheet or bot changes. The signed HttpOnly, Secure, SameSite session cookie expires after 4 hours; server sign-out clears it. Revoking a code blocks new access but does not immediately revoke an already-issued cookie; maximum remaining session time is 4 hours.
- Once authorized, the existing calendar checks the student's code again, retrieves their server progress and enforces the normal door schedule in the UI. A signed-in student can technically inspect or save the client-side materials, including future content; this is not DRM. The teacher-only build remains separate and private.
- Existing personal codes remain valid, but the link host changes; send updated links with the same hash /#access=CODE. Data in Sheets is portable. Local-only drafts, journal or photos from another site origin will not automatically migrate.
- Added copyright notice for Kavia's original content; third-party media retain respective rights.
- day03/grinch-clip-03.mp4 was re-encoded at its original 1280x720 resolution and duration, from 26,535,851 bytes to 22,162,782 bytes, to meet the 25 MiB Workers limit. All other media files unchanged.
- The public welcome retains original structure/styles with a separate small animation/player script. A rendering comparison and real iPhone/Safari tests are still required. The old local teacher edition remains unchanged.
## Local verification BEFORE publishing
- Node syntax check of complete calendar script, Worker and gate JS passed.
- Simulated backend and asset binding: all 848 asset paths checked before login; private assets denied. Wrong and correct code, missing Worker secret, forged cookie, logout, partial MP4 responses and invalid byte range checked successfully.
- Build tested against original full 849-file package: 848 deploy files, no worker source or serve.py in static assets; all below 25 MiB.
- No real Cloudflare, Google Apps Script, Telegram or mobile browser test performed. Do not share new URLs with students until live login, signed-out asset denial, writing answer sync and Safari video tested.
