// Edit index.html, then run "node scripts/sync.cjs". No build is needed to serve the site.
const fs = require('node:fs');
const path = require('node:path');
const root = path.join(__dirname, '..');
const home = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
const check = process.argv.includes('--check');

function once(html, pattern, name) {
    const matches = html.match(pattern);
    if (matches?.length !== 1) throw Error(`Expected one ${pattern} in ${name}`);
    return matches[0];
}

const header = /<h1 class="logo"[^>]*>[\s\S]*?<\/h1>\s*<nav>[\s\S]*?<\/nav>/g;
const copyright = /<span>&copy;[^<]*<\/span>/g;
// Link preview tags for chat apps. Each page keeps its own <title>, which they show as the headline.
const preview = /<meta name="description"[\s\S]*?<meta name="twitter:card"[^>]*>/g;
const sharedHeader = once(home, header, 'index.html').replace(' aria-current="page"', '');
const sharedCopyright = once(home, copyright, 'index.html');
const sharedPreview = once(home, preview, 'index.html');

for (const name of ['about.html', 'music.html', 'tour.html', 'contact.html', 'contact-thank.html']) {
    const file = path.join(root, name);
    const original = fs.readFileSync(file, 'utf8');
    let updated;
    if (name.startsWith('contact')) {
        updated = original.replace(once(original, copyright, name), () => sharedCopyright);
    } else {
        // Clean URLs, as GitHub Pages serves them: about.html is linked as about.
        const link = `href="${name.replace(/\.html$/, '')}"`;
        if (!sharedHeader.includes(link)) throw Error(`Missing ${link} in index.html`);
        const current = sharedHeader.replace(link, link + ' aria-current="page"');
        updated = original.replace(once(original, header, name), () => current);
    }
    updated = updated.replace(once(updated, preview, name), () => sharedPreview);
    if (original === updated) continue;
    if (check) {
        console.error(`${name} differs from index.html. Run node scripts/sync.cjs`);
        process.exitCode = 1;
    } else {
        fs.writeFileSync(file, updated);
        console.log('Updated', name);
    }
}
