// Rubber hose computers walk along the bottom of the screen, right to left, each holding up a sign:
// the news from this page, then the shows from the Dates page.
// Hand-typed pixel art in the 1930s rubber hose style, one character per pixel: big touching eyes with pie-cut
// pupils, an open grin, white gloves with cuffs, noodle limbs without joints and big shiny shoes,
// on a 2000s CRT and desktop case with a floppy slot. Two leg frames make the bouncy walk.
const body = [
    '.kkkk..................kkkk.',
    'kwwwwk................kwwwwk',
    'kwwwwk................kwwwwk',
    'kwwwwk................kwwwwk',
    '.kkkk..................kkkk.',
    '.kwwk..................kwwk.',
    '..kk....................kk..',
    '..k......................k..',
    '.k........................k.',
    '.k..kkkkkkkkkkkkkkkkkkkk..k.',
    '.k..kllllllllllllllllllk..k.',
    '..k.kbkkkkkkkkkkkkkkkkbk.k..',
    '..k.kbkgggkkkggkkkgggkbk.k..',
    '..k.kbkggkwwwkkwwwkggkbk.k..',
    '..k.kbkggkkwwkkkwwkggkbk.k..',
    '...kkbkggkkkwkkkkwkggkbkk...',
    '....kbkggkkkwkkkkwkggkbk....',
    '....kbkgggkkkggkkkgggkbk....',
    '....kbkgkggggggggggkgkbk....',
    '....kbkggkkkkkkkkkkggkbk....',
    '....kbkgggkkkrrkkkgggkbk....',
    '....kbkkkkkkkkkkkkkkkkbk....',
    '....kbbbbbbbbbbbbbbbbdbk....',
    '....kkkkkkkkkkkkkkkkkkkk....',
    '..........kddddddk..........',
    '...kkkkkkkkkkkkkkkkkkkkkk...',
    '...kbbbbbbbbbbbbbbbbbbbbk...',
    '...kbbkkkkkkkkbbbbbbbbgbk...',
    '...kddddddddddddddddddddk...',
    '...kkkkkkkkkkkkkkkkkkkkkk...'
];
const legs = [[
    '..........kk....kk..........',
    '..........kk.....kk.........',
    '.........kk.......kk........',
    '........kk.........kk.......',
    '......kkk...........kk......',
    '.....kk...............kk....',
    '..kwkkkk.............kwkkkk.',
    '.kkkkkkk............kkkkkkk.'
], [
    '..........kk....kk..........',
    '...........kk...kk..........',
    '............kk.kk...........',
    '............kk.kk...........',
    '...........kk...kk..........',
    '..........kk.....kk.........',
    '.......kwkkkk..kwkkkk.......',
    '......kkkkkkk.kkkkkkk.......'
]];
// Black and white, like the old cartoons.
const palette = { k: '#000', w: '#fff', l: '#fff', b: '#fff', d: '#bbb', g: '#fff', r: '#888' };

// One rect per run of equal pixels.
function pixels(rows, top = 0) {
    let svg = '';
    rows.forEach((row, y) => {
        for (const run of row.matchAll(/([^.])\1*/g)) {
            svg += `<rect x="${run.index}" y="${top + y}" width="${run[0].length}" height="1" fill="${palette[run[1]]}"/>`;
        }
    });
    return svg;
}

const walkerTemplate = document.createElement('template');
walkerTemplate.innerHTML = `<div class="walker" aria-hidden="true"><p class="sign"></p>
<svg viewBox="0 0 28 38" shape-rendering="crispEdges">${pixels(body)}
<g class="frame">${pixels(legs[0], body.length)}</g><g class="frame">${pixels(legs[1], body.length)}</g></svg></div>`;

// Disabled for now: press W on the home page to send one walker with the next news item or date.
async function loadItems() {
    const items = [...document.querySelectorAll('.news li')].map(li => ({ text: li.textContent }));
    try {
        const tour = new DOMParser().parseFromString(await (await fetch('tour')).text(), 'text/html');
        for (const li of tour.querySelectorAll('details li')) items.push({ text: li.textContent, date: true });
    } catch {
        // shortcut: if the Dates page cannot be read, only the news walk.
    }
    return items.length ? items : [{ text: 'das internet' }];
}

let items;
let count = 0;
document.addEventListener('keydown', async event => {
    if (event.key.toLowerCase() !== 'w' || event.repeat || event.ctrlKey || event.metaKey || event.altKey) return;
    if (!document.querySelector('.news') || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    items ??= await loadItems();
    const item = items[count++ % items.length];
    const walker = walkerTemplate.content.firstElementChild.cloneNode(true);
    walker.querySelector('.sign').textContent = item.text;
    walker.classList.toggle('date', Boolean(item.date));
    document.body.append(walker);
    // Measure first, then start walking: the class carries the animations.
    const width = walker.offsetWidth;
    const speed = (innerWidth < 700 ? 55 : 80) * (.8 + Math.random() * .4); // pixels per second
    // One jump at a random moment while its middle crosses the middle third of the screen.
    const jumpAt = (width / 2 + innerWidth * (.33 + Math.random() * .34)) / speed;
    walker.style.animationDuration = `${(innerWidth + width) / speed}s, .7s`;
    walker.style.animationDelay = `0s, ${jumpAt}s`;
    walker.classList.add('go');
    walker.addEventListener('animationend', event => {
        if (event.target === walker && event.animationName === 'walk-by') walker.remove();
    });
});
