// Top-left pixel of each face, indexed by filename. Avoid decoding a second copy on canvas.
const colors = ['#8c8dc1', '#003d75', '#072f5b', '#1682b1', '#084a79', '#0d628b', '#d3b881', '#00528f'];
const face = Math.floor(Math.random() * colors.length);
const frame = document.querySelector('main');
document.body.style.backgroundColor = colors[face];
frame.style.backgroundImage = `url("src/img/facesOfTheInternet/face${face}.webp")`;

// Pick the layout once per visit. Resizing must not move controls under the pointer.
function sample(min, max) {
    return min + Math.random() * (max - min);
}

function arrangePhotos(gallery) {
    const photos = Array.from(gallery.children);
    if (!photos.length) return;
    for (let i = photos.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [photos[i], photos[j]] = [photos[j], photos[i]];
    }

    // Avoid the same opening photo on consecutive visits, even with just two.
    try {
        const first = () => photos[0].querySelector('img').getAttribute('src');
        if (photos.length > 1 && sessionStorage.getItem('firstPhoto') === first()) {
            photos.push(photos.shift());
        }
        sessionStorage.setItem('firstPhoto', first());
    } catch {
        // Storage can be disabled or unavailable for local files.
    }

    for (const photo of photos) {
        photo.style.setProperty('--tilt', sample(-9, 9) + 'deg');
        photo.style.width = 'min(' + sample(72, 85) + '%, ' + sample(185, 240) + 'px)';
        photo.style.marginTop = sample(0, 35) + 'px';
    }
    gallery.replaceChildren(...photos);
}

const gallery = document.querySelector('.gallery');
if (gallery) arrangePhotos(gallery);
for (const item of document.querySelectorAll('nav a, h2, .copy, details li, .empty')) {
    item.style.rotate = sample(-3, 3) + 'deg';
}

const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
const letters = document.querySelectorAll('.logo span');

let shakeTimer;
function shakeLetter() {
    const letter = letters[Math.floor(Math.random() * letters.length)];
    if (!frame.hidden && !letter.getAnimations().length) {
        letter.animate([
            { transform: 'translate(-12px, 8px)' },
            { transform: 'translate(12px, -8px)' }
        ], { duration: 80, iterations: 6, direction: 'alternate' });
    }
    shakeTimer = setTimeout(shakeLetter, 3000 + Math.random() * 4000);
}

function flyAroundFrame(event) {
    const letter = event.currentTarget;
    if (reducedMotion.matches || letter.getAnimations().length) return;

    const box = frame.getBoundingClientRect();
    const start = letter.getBoundingClientRect();
    const left = box.left - start.left;
    const right = box.right - start.right;
    const top = box.top - start.top;
    const bottom = box.bottom - start.bottom;
    const path = [[0, 0], [right, top], [right, bottom], [left, bottom], [left, top], [0, 0]];
    letter.animate(path.map(([x, y]) => ({
        transform: `translate(${x}px, ${y}px)`
    })), 1500);
}

if (letters.length && Element.prototype.animate && Element.prototype.getAnimations) {
    letters.forEach(letter => letter.addEventListener('mouseenter', flyAroundFrame));
    function syncMotion() {
        clearTimeout(shakeTimer);
        if (document.hidden || reducedMotion.matches) {
            letters.forEach(letter => letter.getAnimations().forEach(animation => animation.cancel()));
        } else {
            shakeLetter();
        }
    }
    document.addEventListener('visibilitychange', syncMotion);
    reducedMotion.addEventListener('change', syncMotion);
    syncMotion();
}

const link = document.querySelector('.contact-link a');
const cursor = document.querySelector('#spin-cursor');
if (link && cursor) {
    link.addEventListener('mousemove', event => {
        cursor.style.left = event.clientX + 'px';
        cursor.style.top = event.clientY + 'px';
        cursor.hidden = reducedMotion.matches;
    });
    function hideCursor() { cursor.hidden = true; }
    link.addEventListener('mouseleave', hideCursor);
    window.addEventListener('blur', hideCursor);
    reducedMotion.addEventListener('change', hideCursor);
}

// The cursor follows a finger while it touches the screen, then decays after release.
const indicator = document.createElement('div');
indicator.id = 'touch-indicator';
indicator.hidden = true;
document.body.append(indicator);
let hideTimer;
function showTouch(event) {
    if (reducedMotion.matches) return;
    indicator.style.translate = event.touches[0].clientX + 'px ' + event.touches[0].clientY + 'px';
    indicator.classList.remove('decay');
    indicator.hidden = false;
    clearTimeout(hideTimer);
}
function releaseTouch(event) {
    if (event.touches.length || indicator.hidden) return;
    indicator.classList.add('decay');
    hideTimer = setTimeout(() => { indicator.hidden = true; }, 700);
}
document.addEventListener('touchstart', showTouch, { passive: true });
document.addEventListener('touchmove', showTouch, { passive: true });
document.addEventListener('touchend', releaseTouch, { passive: true });
document.addEventListener('touchcancel', releaseTouch, { passive: true });
