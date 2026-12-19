// The two margins are independent stacks. Only the front window is interactive.
const margins = matchMedia('(min-width: 1140px) and (min-height: 340px)');
const still = matchMedia('(prefers-reduced-motion: reduce)');
const stacks = [];
const depth = 12;
const dialog = document.createElement('div');
dialog.className = 'error-window';
dialog.innerHTML = `
    <div class="title-bar"><span>Das Internet</span>
        <button type="button" aria-label="Close window"></button>
    </div>
    <p>Das Internet is not responding.</p>
    <button type="button">OK</button>`;

function addWindow(stack) {
    const box = dialog.cloneNode(true);
    const previous = stack.lastElementChild;
    if (previous) previous.inert = true;
    box.style.setProperty('--step', stack.childElementCount);
    stack.append(box);
}

function makeDebris(side) {
    // Reuse a fixed pool of fragments instead of copying dialogs on each scroll.
    const layer = document.createElement('div');
    layer.className = 'window-debris ' + side;
    layer.inert = true;
    for (let i = 0; i < 16; i++) {
        const fragment = dialog.cloneNode(true);
        fragment.style.top = (i * 7 - 7) + '%';
        fragment.style.left = ((i * 37) % 70 - 30) + '%';
        layer.append(fragment);
    }
    return layer;
}

function setupWindows() {
    clearTimeout(repaintTimer);
    for (const { stack, debris } of stacks) {
        stack.remove();
        debris?.remove();
    }
    stacks.length = 0;
    if (!margins.matches) return;
    for (const side of ['left', 'right']) {
        const stack = document.createElement('div');
        const debris = still.matches ? null : makeDebris(side);
        stack.className = 'error-stack ' + side;
        stack.addEventListener('click', event => {
            if (!event.target.closest('button')) return;
            stack.classList.remove('repaint');
            debris?.classList.remove('tearing');
            stack.lastElementChild.remove();
            const next = stack.lastElementChild;
            if (next) {
                next.inert = false;
                if (event.detail === 0) next.querySelector('button').focus({ preventScroll: true });
            }
        });
        if (debris) document.body.append(debris);
        document.body.append(stack);
        stacks.push({ stack, debris });
        for (let i = 0; i < (still.matches ? 1 : 5); i++) addWindow(stack);
    }
}

// A repaint can happen without scrolling. Never reopen dismissed windows at idle.
let repaintTimer;
function repaintMargins() {
    clearTimeout(repaintTimer);
    repaintTimer = setTimeout(() => {
        for (const { stack, debris } of stacks) {
            stack.classList.remove('repaint');
            debris?.classList.remove('tearing');
        }
    }, 950);
    for (const { stack, debris } of stacks) {
        if (!debris || !stack.childElementCount || stack.matches(':focus-within')) continue;
        stack.classList.add('repaint');
        debris.classList.add('tearing');
        debris.style.setProperty('--shift', Math.floor(Math.random() * 110 - 55) + 'px');
    }
}

// Wheel input works even when the page fits the viewport. Never cancel native scrolling.
let lastShift = 0;
function shiftWindows(direction) {
    if (!stacks.length || still.matches || !direction || document.body.classList.contains('maximized')) return;
    if (performance.now() - lastShift < 75) return;
    lastShift = performance.now();
    for (const { stack } of stacks) {
        if (stack.matches(':focus-within')) continue;
        if (stack.childElementCount < depth) addWindow(stack);
        const limit = innerHeight - 274;
        let y = stack.offsetTop + Math.sign(direction) * 32;
        if (y > limit) y = 0;
        if (y < 0) y = limit;
        stack.style.top = 'min(' + y + 'px, 100vh - 274px)';
    }
    repaintMargins();
}

window.addEventListener('wheel', event => {
    if (!event.ctrlKey) shiftWindows(event.deltaY);
}, { passive: true });
let previousScroll = window.scrollY;
window.addEventListener('scroll', () => {
    shiftWindows(window.scrollY - previousScroll);
    previousScroll = window.scrollY;
}, { passive: true });
margins.addEventListener('change', setupWindows);
still.addEventListener('change', setupWindows);
setupWindows();

// Enhance the static page only when the controls can work.
const contentWindow = document.querySelector('main');
const titleBar = document.createElement('div');
titleBar.className = 'title-bar';
titleBar.innerHTML = `
    <span aria-hidden="true"></span>
    <button type="button" aria-label="Minimize"></button>
    <button type="button" aria-label="Maximize"></button>
    <button type="button" aria-label="Close Das Internet"></button>`;
const [minimize, maximize, closePage] = titleBar.querySelectorAll('button');
const reopen = document.createElement('button');
reopen.className = 'reopen';
reopen.hidden = true;
document.body.append(reopen);
contentWindow.prepend(titleBar);
contentWindow.classList.add('desktop-window');

function setMaximized(active) {
    document.body.classList.toggle('maximized', active);
    maximize.setAttribute('aria-label', active ? 'Restore down' : 'Maximize');
}

function hidePage(closed) {
    if (closed) setMaximized(false);
    contentWindow.hidden = true;
    scheduleGlitch();
    reopen.textContent = closed ? 'Open Das Internet' : 'Restore Das Internet';
    reopen.hidden = false;
    reopen.focus({ preventScroll: true });
}

minimize.onclick = () => hidePage(false);
closePage.onclick = () => hidePage(true);
maximize.onclick = () => setMaximized(!document.body.classList.contains('maximized'));
titleBar.ondblclick = event => {
    if (!event.target.closest('button')) maximize.click();
};
reopen.onclick = () => {
    reopen.hidden = true;
    contentWindow.hidden = false;
    scheduleGlitch();
    minimize.focus({ preventScroll: true });
};

// Most bursts stay in the margins. Occasionally the artwork tears too.
let glitchTimer;
function scheduleGlitch() {
    clearTimeout(glitchTimer);
    contentWindow.classList.remove('jitter');
    if (document.hidden || still.matches || contentWindow.hidden) return;
    glitchTimer = setTimeout(() => {
        const roll = Math.random();
        if (roll < .35) contentWindow.classList.add('jitter');
        if (roll > .22 && stacks.length && !document.body.classList.contains('maximized')) {
            repaintMargins();
        }
        glitchTimer = setTimeout(scheduleGlitch, 350);
    }, 7000 + Math.random() * 10000);
}

document.addEventListener('visibilitychange', scheduleGlitch);
still.addEventListener('change', scheduleGlitch);
scheduleGlitch();
