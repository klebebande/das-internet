# Das Internet

Open `index.html` directly or run `python3 -m http.server 8000 --bind 127.0.0.1` from this folder and visit [the local site](http://127.0.0.1:8000/). The public pages need no build, dependencies or server-side code.

## Editing the site

| Change | Edit |
| --- | --- |
| Welcome text | The `h2` in `index.html` |
| Logo, navigation or copyright | Edit `index.html`, then run `node scripts/sync.cjs` to update the other static pages |
| Biography, gallery or music text | `about.html` and `music.html`, or the Webmaster editor |
| Dates | One plain `li` per show in `tour.html`. Leave `<ul></ul>` for no shows |
| Contact form and confirmation | `contact.html` and `contact-thank.html` |
| Appearance and interactions | `src/css/` and `src/js/`. The Windows effects and spray styles have their own files |

The shared markup stays in the HTML so links and text work with scripts disabled. Run `node scripts/sync.cjs --check` to check for differences without writing files.

## Webmaster

**Publish writes to GitHub even from localhost.** The editor at `/admin/` reads the deployed repository branch, `klebebande/das-internet` on `main`. Pull remote changes before editing the same pages locally. Sign in over HTTPS or localhost with a fine-grained GitHub token restricted to that repository with Contents read/write. Refresh or log out to clear it.

Page options in `admin/index.html` select the editable fields. Keep one plain `h2` per page. About and Music use `p.copy`. Dates uses one plain list and `p.empty`. Use the editor for About PNGs. Images upload before the page update, so removing a photo or canceling after an upload can leave files in `src/gallery/`.

## Local checks

With Node, Playwright and Chrome available, run `node tests/admin.cjs`. It simulates GitHub in memory. Sample dates and photos disappear when the test ends. It never needs a real token.
