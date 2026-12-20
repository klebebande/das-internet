// Run with Node and Playwright installed. No server, credentials or real network requests.
const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname, '..');
const site = 'http://localhost';
const files = new Map();

async function respond(route) {
    const request = route.request();
    const url = new URL(request.url());
    if (url.origin === site || url.origin === 'https://dasinternet.online') {
        const name = url.pathname.slice(1);
        const saved = files.get(name);
        if (!saved) {
            const local = path.join(root, name);
            if (!fs.existsSync(local)) return route.fulfill({ status: 404 });
            return route.fulfill({ path: local });
        }
        const contentType = name.endsWith('.png') ? 'image/png' : 'text/html; charset=utf-8';
        return route.fulfill({ body: saved.body, contentType });
    }

    if (url.origin !== 'https://api.github.com') return route.abort();
    const name = url.pathname.split('/contents/')[1];
    if (!name) return route.fulfill({ json: { permissions: { push: true } } });
    const saved = files.get(name);
    const sha = saved?.sha ?? (name.endsWith('.png') ? undefined : 'initial');
    if (request.method() === 'PUT') {
        const update = request.postDataJSON();
        if (update.sha !== sha) {
            return route.fulfill({ status: 409, json: {} });
        }
        const body = Buffer.from(update.content, 'base64');
        files.set(name, { sha: (sha || '') + '-updated', body });
        return route.fulfill({ json: { content: { sha: files.get(name).sha } } });
    }
    const body = saved?.body ?? fs.readFileSync(path.join(root, name));
    return route.fulfill({ json: { sha, content: body.toString('base64') } });
}

async function test(page) {
    await page.route('**/*', respond);
    page.on('dialog', dialog => dialog.accept());
    page.setDefaultTimeout(10000);
    await page.goto(site + '/admin/index.html');

    async function login() {
        await page.fill('#token', 'demo-only');
        await page.click('#login button');
        await page.getByText('Loaded tour.html', { exact: false }).waitFor();
    }

    async function save() {
        await page.click('#publish');
        await page.getByText('Saved. The live page', { exact: false }).waitFor();
    }

    async function selectPage(name) {
        await page.selectOption('#page', name);
        await page.getByText('Loaded ' + name, { exact: false }).waitFor();
    }

    const dates = ['12.04. · Berlin', '24.05. · Zürich', '06.06. · Hamburg'];
    await login();
    await page.fill('#heading', 'Test dates');
    await page.fill('#copy', dates.join('\n'));
    await save();
    await page.fill('#copy', dates.join('\n\n') + '\n');
    assert(await page.isDisabled('#publish'));
    await selectPage('about.html');
    // Remove existing photos only in this test's in-memory repository.
    const remove = page.locator('#gallery button');
    while (await remove.count()) await remove.first().click();
    await page.fill('#copy', 'Gallery test: <text> & umlauts äöü');
    const images = [0, 1, 3].map(n => path.join(root, 'src/img/facesOfTheInternet/face' + n + '.png'));
    await page.setInputFiles('#upload', images);
    await page.getByText('Review the photos', { exact: false }).waitFor();
    await page.locator('#gallery input').first().fill('Test & "caption"');
    await save();
    await page.click('#logout');
    await login();
    assert.equal(await page.inputValue('#copy'), dates.join('\n'));
    await selectPage('about.html');
    assert.equal(await page.locator('#gallery input').first().inputValue(), 'Test & "caption"');
    assert.equal(await page.locator('#gallery img').count(), 3);

    // A concurrent edit must not be overwritten or clear the local draft.
    files.get('about.html').sha = 'newer';
    await page.fill('#copy', 'Unpublished draft');
    await page.click('#publish');
    await page.getByText('Newer version', { exact: false }).waitFor();
    assert.equal(await page.inputValue('#copy'), 'Unpublished draft');
    await page.click('#logout');

    await login();
    await selectPage('index.html');
    await page.fill('#heading', 'Home <test> & $&');
    await page.fill('#copy', 'New single <out> & $&\n\n  Tour soon  ');
    await save();
    await selectPage('music.html');
    assert(await page.isHidden('#photos'));
    await page.fill('#copy', 'Track one\nTrack two');
    await save();
    await page.goto(site + '/index.html');
    assert.equal(await page.textContent('h2'), 'Home <test> & $&');
    assert.deepEqual(await page.locator('.news li').allTextContents(), ['New single <out> & $&', 'Tour soon']);
    await page.goto(site + '/music.html');
    assert.equal(await page.textContent('.copy'), 'Track one\nTrack two');

    let previousFirst;
    for (const width of [320, 390, 768, 1440]) {
        await page.setViewportSize({ width, height: 800 });
        await page.goto(site + '/tour.html');
        await page.click('summary');
        assert.deepEqual(await page.locator('details li').allTextContents(), dates);
        assert(await page.evaluate(() => document.documentElement.scrollWidth === innerWidth));
        await page.goto(site + '/about.html');
        assert.equal(await page.textContent('.copy'), 'Gallery test: <text> & umlauts äöü');
        assert.equal(await page.locator('.gallery img').count(), 3);
        const first = await page.locator('.gallery img').first().getAttribute('src');
        assert.notEqual(first, previousFirst);
        previousFirst = first;
        await page.locator('.gallery img').last().scrollIntoViewIfNeeded();
        await page.waitForFunction(() => [...document.querySelectorAll('.gallery img')].every(img => img.naturalWidth));
        assert(await page.evaluate(() => document.documentElement.scrollWidth === innerWidth));
    }
}

(async () => {
    const browser = await chromium.launch({ channel: 'chrome' });
    try {
        const page = await browser.newPage({ serviceWorkers: 'block' });
        await test(page);
        console.log('Passed: all four editor pages, conflicts and gallery layout at four widths.');
    } finally {
        await browser.close();
    }
})();
