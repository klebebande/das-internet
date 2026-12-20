---
name: dasinternet
description: Maintain, review or extend the Das Internet band website at dasinternet.online. Use for page, tour, contact, styling, asset and interaction changes in this repository.
---

# Das Internet

Keep the deliberately chaotic early-2000s band homepage feel. Use hand-written HTML, local assets, CSS and small deferred scripts. No build or package install is needed. Open index.html directly or serve the root with `python3 -m http.server 8000 --bind 127.0.0.1`.

## Where to edit

- Edit the logo, navigation and shared copyright in index.html. Run `node scripts/sync.cjs` to update the other static files. The Shlop logo uses one span per letter and positional colors in src/css/styles.css. Preserve the rainbow, bevels, loud colors, stretched contact link and custom SVG cursors. Keep Home, About, Music and Dates in that order. Dates uses tour.html. The duplicated header keeps navigation usable with scripts off.
- Edit the list inside tour.html details for concert dates. Keep the spray bottle summary keyboard accessible. src/css/tour.css anchors the bottle on the left at every width and reserves its space when closed. Only publish confirmed shows. Use <ul></ul> when empty. Keep the stepped pixel spray temporary with four pixel stars and no static wedge or panel.
- All four navigation pages load src/js/main.js. The random face uses face0.webp through face7.webp in src/img/facesOfTheInternet. Match each colors entry to the corresponding top-left pixel when replacing artwork. Keep file case exact. Keep the source PNGs. Encode the faces and spray bottle with cwebp -q 88. Alternate images are outside the rotation.
- Contact and contact-thank.html share src/css/contact.css. Contact alone runs src/js/contact.js for movement-triggered muted video. Preserve the ü in src/figureninsülze.mp4. Keep FormSubmit field names and destination intact unless requested. Match the absolute _next URL to CNAME and contact-thank.html when moving domains. CAPTCHA is currently disabled.
- Use relative links for local navigation. Keep pages scrollable and usable without scripts. Honor reduced motion. Avoid global listeners for page-specific controls, canvas sampling, JS viewport sizing and continuous idle animation loops.

## Check changes

Run `node scripts/sync.cjs --check`, `git diff --check`, `node --check src/js/main.js` and `node --check src/js/contact.js`. Check all six public pages at 320px and desktop widths with scripts on and off. Check console errors, missing resources, horizontal overflow, keyboard navigation, bottle toggle, homepage contact link and return links. Verify empty and invalid email fields block submission. Avoid sending test messages without permission. With motion enabled check hover letters, spin cursor, touch indicator (follows the finger on all four window pages, decays after release) and video pause after movement stops.

Keep these notes current. Claude reads this folder and Codex uses the .agents/skills/dasinternet symlink.

## Web Editor

Open /admin/ via localhost or HTTPS. This static editor reads the GitHub version of klebebande/das-internet on main (Pages root), even when running locally. Publish commits directly to main. Use a fine-grained token limited to this repository with Contents read/write. Keep tokens in memory only. Never include credentials in files, chat, logs or URLs.

The options in admin/index.html define the editable fields. Keep exactly one plain-text h2 per editable page. About, Music and Dates hide it visually because the yellow pressed nav button marks the current page. About and Music each use one plain-text p.copy. Keep the Tour ul and li elements plain and attribute-free so the editor can replace only those regions. Test login, Unicode, escaped text, save conflicts and logout with mocked GitHub responses. Check the summary stays in place when toggled at phone and desktop sizes.

About alone has a PNG gallery. Keep the div.gallery and generated figures compatible with admin/gallery.js. Accept multiple PNGs, keep transparency and cap the long edge at 1600px. Publish files to src/gallery/ before updating about.html. Removed or partially published files remain in GitHub. Test invalid files, captions, retry and removal with mocked API calls. Run node --check on both admin scripts. The editor requires these page templates on main before use.

## Windows artwork and visual review

Always inspect browser screenshots yourself at the actual display size, including a narrow phone and desktop. Check animated effects at multiple points, after settling and with reduced motion. Compare new visual treatments against period references for what a late-1990s or early-2000s web author could plausibly draw or animate. Keep compact pixel lettering, flat navy title bars, square grey bevels and low-color icons. Use modern browser features for reliable behavior.

The four navigation pages load windows.css and windows.js. Check minimize, maximize, close, reopen and the capped desktop error stacks. Keep the heavy scroll artifacts in the margins. Each visit picks one glitch mode 50:50: error stacks in the margins that duplicate on scroll, or no stacks and the hung-window smear, where copies of the main window stick along wandering paths (newest 140 kept) until minimize or close. The page never scrolls; only the window content scrolls under a sticky title bar, and that scroll drives the glitches. Trails stay inert, contained and behind the real window; idle bursts stop once the trail is full. Preserve clickable targets and reduced motion. The actual controls must remain clickable.
Leave the main title bar unlabelled with just the pixel monitor and window controls.
Use the same custom cursor states on the page, title bars and desktop margins. Keep input text cursors and the spinning contact link. Use a recessed grey status bar for copyright. Keep the spray and its text free of black backgrounds and blurred shadows.

Gallery order, widths, margins and angles are sampled once per page load. When session storage is available and the gallery has multiple photos, remember only the first image path to prevent consecutive repeats. Keep show order and navigation predictable. Dates use outlined yellow Shlop on every background. Use the offline tests/admin.cjs with Node, Playwright and Chrome to test the simulated save and reload workflow. Port 8000 serves the real working tree. A temporary demo on 8001 may exist during development. Keep sample content out of the public HTML.
