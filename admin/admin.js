const repo = 'https://api.github.com/repos/klebebande/das-internet';
const login = document.querySelector('#login');
const editor = document.querySelector('#editor');
const page = document.querySelector('#page');
const heading = document.querySelector('#heading');
const copy = document.querySelector('#copy');
const publish = document.querySelector('#publish');
const copyLabel = document.querySelector('#copy-label');
const photoSection = document.querySelector('#photos');
const previewTitle = document.querySelector('#preview-title');
const previewCopy = document.querySelector('#preview-copy');
const state = document.querySelector('#state');
const statusLine = document.querySelector('#status');
const logout = document.querySelector('#logout');
let token = '';
let file;

if (!window.isSecureContext || !['https:', 'http:'].includes(location.protocol)) {
    login.hidden = true;
    statusLine.textContent = 'Open this editor over HTTPS or localhost.';
}

async function github(path, body) {
    const response = await fetch(repo + path, {
        method: body ? 'PUT' : 'GET',
        headers: { Authorization: 'Bearer ' + token, 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
        cache: 'no-store',
        redirect: 'error',
        signal: AbortSignal.timeout(20000)
    });
    if (response.status === 409) throw Error('A newer version was published. Copy your edits and reload.');
    if (response.status === 401) throw Error('Invalid or expired token.');
    if (!response.ok) throw Error('Error ' + response.status + '. Check the token.');
    return response.json();
}

function saveFile(path, content, sha) {
    return github('/contents/' + path, {
        message: 'Publish ' + path + ' via Web Editor',
        branch: 'main',
        content,
        sha
    });
}

async function run(task) {
    const controls = document.querySelectorAll('button, input, select, textarea');
    controls.forEach(control => control.disabled = true);
    statusLine.textContent = 'Connecting…';
    try {
        await task();
    } catch (error) {
        statusLine.textContent = error.message;
        if (!file) token = '';
        if (file) page.value = file.name;
    } finally {
        controls.forEach(control => control.disabled = false);
        if (file) updatePreview();
    }
}

// Replace only the text regions. Never render remote markup inside the editor.
const titleBlock = /<h2>([^<]*)<\/h2>/g;
const listBlock = /<ul>\s*(?:<li>[^<]*<\/li>\s*)*<\/ul>/g;
const copyBlock = /<p class="copy">([^<]*)<\/p>/g;

// Fail closed if the page grows a second editable region of the same kind.
function uniqueBlock(source, pattern) {
    const matches = [...source.matchAll(pattern)];
    if (matches.length !== 1) throw Error('Unexpected page layout. Check the HTML on main.');
    return matches[0];
}

const codec = document.createElement('textarea');

function decode(text) {
    codec.innerHTML = text;
    return codec.textContent;
}

function escapeText(text) {
    codec.textContent = text.trim();
    return codec.innerHTML;
}

async function loadPage() {
    const option = page.selectedOptions[0];
    const name = option.value;
    // data-list holds the label of a page's one-item-per-line list (tour dates, news).
    const list = option.dataset.list;
    const hasCopy = option.hasAttribute('data-copy');
    const hasGallery = option.hasAttribute('data-gallery');
    const data = await github('/contents/' + name + '?ref=main');
    const source = new TextDecoder('utf-8', { fatal: true }).decode(
        Uint8Array.from(atob(data.content), char => char.charCodeAt(0))
    );
    const title = decode(uniqueBlock(source, titleBlock)[1]);
    let text = '';
    if (list) {
        const items = uniqueBlock(source, listBlock)[0];
        text = Array.from(items.matchAll(/<li>([^<]*)<\/li>/g), m => decode(m[1])).join('\n');
    } else if (hasCopy) {
        text = decode(uniqueBlock(source, copyBlock)[1]);
    }
    // The preview shows the page's own empty-list text, if it has one.
    const empty = list && source.match(/<p class="empty">([^<]*)<\/p>/);
    const fallback = empty ? decode(empty[1]) : '';
    photos = hasGallery ? readPhotos(source) : [];
    heading.value = title;
    copy.value = text;
    copyLabel.textContent = list ?? 'Page text';
    copyLabel.hidden = copy.hidden = !list && !hasCopy;
    photoSection.hidden = !hasGallery;
    file = { name, source, sha: data.sha, list: Boolean(list), fallback };
    file.saved = draft();
    showPhotos();
    statusLine.textContent = 'Loaded ' + name + '.';
}

login.onsubmit = event => {
    event.preventDefault();
    token = login.querySelector('input').value.trim();
    login.reset();
    run(async () => {
        const repository = await github('');
        if (!repository.permissions?.push) throw Error('This token cannot publish.');
        await loadPage();
        login.hidden = true;
        editor.hidden = logout.hidden = false;
    });
};

// Compare exactly what will be published, including normalized list lines.
function draft() {
    const text = file.list
        ? copy.value.split('\n').map(line => line.trim()).filter(Boolean).join('\n')
        : copy.value.trim();
    return {
        heading: heading.value.trim(),
        text,
        gallery: photoSection.hidden ? '' : galleryHTML()
    };
}

function hasEdits(next = draft()) {
    return Object.keys(next).some(key => next[key] !== file.saved[key]);
}

function updatePreview() {
    const next = draft();
    const dirty = hasEdits(next);
    previewTitle.textContent = next.heading;
    previewCopy.textContent = next.text || file.fallback;
    state.textContent = !next.heading ? 'Enter a heading.' : dirty ? 'Unsaved changes' : 'Up to date';
    publish.disabled = !dirty || !next.heading;
}

editor.oninput = event => {
    if (event.target === page || event.target === upload) return;
    statusLine.textContent = '';
    updatePreview();
};

function editedSource(next) {
    let source = file.source;
    if (next.heading !== file.saved.heading) {
        source = source.replace(titleBlock, () => '<h2>' + escapeText(next.heading) + '</h2>');
    }
    if (next.gallery !== file.saved.gallery) {
        source = source.replace(galleryBlock, () => next.gallery);
    }
    if (next.text === file.saved.text) return source;
    if (!file.list) {
        return source.replace(copyBlock, () => '<p class="copy">' + escapeText(next.text) + '</p>');
    }
    const lines = next.text.split('\n').map(text => '                <li>' + escapeText(text) + '</li>');
    const list = next.text ? ['<ul>', ...lines, '            </ul>'].join('\n') : '<ul></ul>';
    return source.replace(listBlock, () => list);
}

function canDiscard() {
    return !hasEdits() || confirm('Discard unsaved edits?');
}

page.onchange = () => {
    if (!canDiscard()) {
        page.value = file.name;
        return;
    }
    run(loadPage);
};

editor.onsubmit = event => {
    event.preventDefault();
    const next = draft();
    if (!next.heading || !hasEdits(next)) return;
    if (!confirm('Publish ' + file.name + '?')) return;
    run(async () => {
        const source = editedSource(next);
        const bytes = new TextEncoder().encode(source);
        const content = btoa(Array.from(bytes, byte => String.fromCharCode(byte)).join(''));
        await publishPhotos();
        const result = await saveFile(file.name, content, file.sha);
        file = { ...file, saved: next, source, sha: result.content.sha };
        statusLine.textContent = 'Saved. The live page usually updates in 1–2 minutes. Checking…';
        watchLive(file.name, source);
    });
};

// Poll the live site until it serves the published file. The query string skips the 10-minute CDN cache.
async function watchLive(name, source) {
    for (let tries = 0; tries < 30; tries++) {
        await new Promise(resolve => setTimeout(resolve, 10000));
        if (file?.source !== source) return; // logged out, switched page or published again
        try {
            const live = await fetch(site + name + '?v=' + Date.now(), { cache: 'no-store' });
            if (live.ok && await live.text() === source) {
                if (file?.source === source) statusLine.textContent = 'Live now on dasinternet.online. Reload the page to see it.';
                return;
            }
        } catch {}
    }
    if (file?.source === source) statusLine.textContent = 'Saved, but the live page has not updated after 5 minutes. Check again later.';
}

logout.onclick = () => {
    if (!canDiscard()) return;
    token = '';
    file = null;
    photos = [];
    showPhotos();
    editor.reset();
    editor.hidden = logout.hidden = true;
    login.hidden = false;
    statusLine.textContent = '';
    login.querySelector('input').focus();
};

window.addEventListener('beforeunload', event => {
    if (file && hasEdits()) {
        event.preventDefault();
        event.returnValue = true;
    }
});

window.addEventListener('pagehide', () => { token = ''; });
window.addEventListener('pageshow', event => {
    if (event.persisted) location.reload();
});
