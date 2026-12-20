// The two margins are independent stacks. Only the front window is interactive.
const margins = matchMedia('(min-width: 1140px) and (min-height: 340px)');
const still = matchMedia('(prefers-reduced-motion: reduce)');
const stacks = [];
const depth = 12;
// Each visit gets one glitch: error stacks in the margins, or the hung-window smear with no stacks.
const smear = Math.random() < .5;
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
    if (!margins.matches || (smear && !still.matches)) return;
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

// Wheel input works even when the window content fits. Never cancel native scrolling.
let lastShift = 0;
function shiftWindows(direction) {
    if (still.matches || !direction || document.body.classList.contains('maximized')) return;
    if (performance.now() - lastShift < 75) return;
    lastShift = performance.now();
    if (smear) {
        if (!contentWindow.hidden) {
            stampSnake();
            endSnake(1200);
        }
        return;
    }
    for (const { stack } of stacks) {
        if (stack.matches(':focus-within')) continue;
        if (stack.childElementCount < depth) addWindow(stack);
        const limit = innerHeight - 274;
        let y = stack.offsetTop + Math.sign(direction) * 32;
        if (y > limit) y = 0;
        if (y < 0) y = limit;
        stack.style.top = 'min(' + y + 'px, 100vh - 274px)';
    }
    playGlitch();
}

window.addEventListener('wheel', event => {
    if (!event.ctrlKey) shiftWindows(event.deltaY);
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
// The page never scrolls. Touch devices report scrolling only on the window.
let previousInner = 0;
contentWindow.addEventListener('scroll', () => {
    shiftWindows(contentWindow.scrollTop - previousInner);
    previousInner = contentWindow.scrollTop;
}, { passive: true });

function setMaximized(active) {
    document.body.classList.toggle('maximized', active);
    maximize.setAttribute('aria-label', active ? 'Restore down' : 'Maximize');
}

function hidePage(closed) {
    if (closed) setMaximized(false);
    contentWindow.hidden = true;
    clearSmear();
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

// Copies of the window stick along wandering paths until the window is minimized or closed.
const trail = document.createElement('div');
trail.className = 'window-trail';
trail.inert = true;
let snake = null;
let smearTimer;
const trailCap = () => innerWidth < 700 ? 40 : 140;

function startSnake() {
    const rect = contentWindow.getBoundingClientRect();
    const copy = contentWindow.cloneNode(true);
    copy.querySelector('#spin-cursor')?.remove();
    copy.querySelectorAll('[id]').forEach(node => node.removeAttribute('id'));
    copy.style.width = rect.width + 'px';
    copy.style.height = rect.height + 'px';
    copy.style.overflow = 'hidden';
    snake = {
        copy, x: rect.left, y: rect.top, originX: rect.left, originY: rect.top,
        angle: Math.random() * 2 * Math.PI, count: 0
    };
    document.body.prepend(trail);
}

function stampSnake() {
    if (!snake) startSnake();
    if (snake.count >= (innerWidth < 700 ? 14 : 28)) return;
    const dx = snake.x - snake.originX;
    const dy = snake.y - snake.originY;
    // Wiggle like a hand on the mouse and curl back before the smear leaves the screen.
    snake.angle = Math.hypot(dx, dy) > Math.min(innerWidth, innerHeight) * .3
        ? Math.atan2(-dy, -dx) + (Math.random() - .5)
        : snake.angle + (Math.random() - .5) * 1.2;
    snake.x += Math.cos(snake.angle) * 15;
    snake.y += Math.sin(snake.angle) * 15;
    const echo = snake.copy.cloneNode(true);
    echo.style.left = Math.round(snake.x) + 'px';
    echo.style.top = Math.round(snake.y) + 'px';
    trail.append(echo);
    snake.count++;
    // shortcut: keeps only the newest copies so long visits stay fast.
    while (trail.childElementCount > trailCap()) trail.firstElementChild.remove();
}

// The next gesture starts a new snake from the window. Painted copies stay.
function endSnake(delay) {
    clearTimeout(smearTimer);
    smearTimer = setTimeout(() => { snake = null; }, delay);
}

function clearSmear() {
    clearTimeout(smearTimer);
    trail.remove();
    trail.replaceChildren();
    snake = null;
}

let glitchTimer;
let burstTimer;

function endBurst() {
    clearInterval(burstTimer);
    burstTimer = null;
}

function playGlitch() {
    if (burstTimer || still.matches || document.hidden || document.body.classList.contains('maximized')) return;
    if (smear) {
        // Scrolling can still repaint a full trail. Idle bursts stop adding work.
        if (contentWindow.hidden || trail.childElementCount >= trailCap()) return;
        let steps = 0;
        burstTimer = setInterval(() => {
            stampSnake();
            if (++steps < 18) return;
            endBurst();
            endSnake(0);
        }, 45);
    } else if (stacks.some(({ stack }) => stack.childElementCount && !stack.matches(':focus-within'))) {
        repaintMargins();
    }
}

// Idle bursts wait until the visitor is idle: a burst copies the window up to 18 times and would
// stall whatever they are doing, like cranking the cassette.
let lastActivity = 0;
for (const type of ['pointermove', 'pointerdown', 'keydown']) {
    document.addEventListener(type, () => { lastActivity = performance.now(); }, { passive: true });
}

function scheduleGlitch() {
    clearTimeout(glitchTimer);
    if (document.hidden || still.matches || contentWindow.hidden) {
        endBurst();
        return;
    }
    glitchTimer = setTimeout(() => {
        if (performance.now() - lastActivity > 1000) playGlitch();
        scheduleGlitch();
    }, 3500 + Math.random() * 3500);
}

document.addEventListener('visibilitychange', scheduleGlitch);
still.addEventListener('change', scheduleGlitch);
scheduleGlitch();
