// The deck: the cassette in the middle, wound by hand with a pencil.
// Pick the pencil up, stick it into a reel and circle around it. Its tape position drives the audio.
import { makeTape } from './tape.js';
import { loadTape, MIN_TAPE_SECONDS } from './tape-audio.js';

const deck = document.querySelector('.deck');
const cassette = deck.querySelector('.cassette');
const pencil = deck.querySelector('.pencil');
const crank = deck.querySelector('.crank');
const hint = deck.querySelector('.hint');
const tape = makeTape(cassette, MIN_TAPE_SECONDS);
const hints = {
    rest: 'Pick up the pencil.',
    held: 'Stick it into a reel hole.',
    cranking: 'Circle around the reel to wind the tape.',
    end: 'End of tape. Turn the other way.'
};
// rest, held, or the reel the pencil is in: left or right.
let state = 'rest';
let last = null; // last pointer angle around the cranked reel
let audio = null;
let crankRate = 0; // smoothed turns per second
let lastTurn = 0;

const cranking = () => state === 'left' || state === 'right';
const toggle = () => setState(state === 'rest' ? 'held' : 'rest');

function say(text) {
    if (hint.textContent !== text) hint.textContent = text;
}

function drawCrank() {
    crank.style.rotate = cranking() ? tape.reels[state].angle + 'deg' : '';
    if (cranking()) crank.style.translate = '';
}

function setState(next) {
    state = next;
    deck.dataset.state = next;
    deck.dataset.aim = '';
    pencil.setAttribute('aria-pressed', next !== 'rest');
    pencil.setAttribute('aria-label', next === 'rest' ? 'Pick up the pencil' : 'Put the pencil down');
    crank.hidden = next === 'rest';
    last = null;
    say(hints[cranking() ? 'cranking' : next]);
    if (cranking()) audio?.resume();
    else audio?.suspend();
    drawCrank();
}

// Gearing: tape speed grows with the square root of crank speed, so everyday cranking stays near
// normal pitch: a quarter turn a second plays at half speed, one turn at normal, four at double.
function geared(degrees) {
    const now = performance.now();
    const elapsed = Math.min(.1, Math.max(.001, (now - lastTurn) / 1000));
    lastTurn = now;
    crankRate += (Math.abs(degrees) / 360 / elapsed - crankRate) * Math.min(1, elapsed / .08);
    return degrees / Math.sqrt(Math.max(crankRate, .25));
}

// Clockwise winds tape onto the cranked reel.
function turn(degrees) {
    if (!tape.wind(state, tape.secondsFor(state, geared(degrees)))) {
        say(hints.end);
        return;
    }
    say(hints.cranking);
    drawCrank();
    audio?.seek(tape.at);
}

// Plain bounds checks: hit testing (elementFromPoint) took 375 ms on phones here.
function overCassette(event) {
    const box = cassette.getBoundingClientRect();
    return event.clientX >= box.left && event.clientX <= box.right && event.clientY >= box.top && event.clientY <= box.bottom;
}

// Drop or click anywhere on the cassette: the pencil goes into the nearer reel.
function sideAt(event) {
    const box = cassette.getBoundingClientRect();
    return event.clientX < box.left + box.width / 2 ? 'left' : 'right';
}

// Angle of the pointer around the cranked hub, or null right over the hub where the angle jumps wildly.
function pointerAngle(event) {
    const box = tape.reels[state].hole.getBoundingClientRect();
    const x = event.clientX - box.left - box.width / 2;
    const y = event.clientY - box.top - box.height / 2;
    return Math.hypot(x, y) < box.width / 2 ? null : Math.atan2(y, x) * 180 / Math.PI;
}

// The held pencil's tip sits on the pointer (its artwork tip is the bottom-left corner).
// Positioned inside the cassette: its glass backdrop filter would also anchor a fixed element.
function holdAt(x, y) {
    const box = cassette.getBoundingClientRect();
    crank.style.translate = `${x - box.left}px ${y - box.top - crank.offsetHeight}px`;
}

cassette.addEventListener('pointerdown', event => {
    if (state === 'rest') return;
    event.preventDefault();
    setState(sideAt(event));
});

// Once the pencil is in, circling the pointer around the reel cranks it. Touch cranks while dragging.
const area = deck.closest('main') ?? document.body;
area.addEventListener('pointermove', event => {
    if (state === 'held') {
        holdAt(event.clientX, event.clientY);
        // Light up the hole the pencil would go into.
        const aim = overCassette(event) ? sideAt(event) : '';
        if (deck.dataset.aim !== aim) deck.dataset.aim = aim;
    }
    if (!cranking()) return;
    const now = pointerAngle(event);
    if (last !== null && now !== null) turn((now - last + 540) % 360 - 180);
    last = now;
});
area.addEventListener('pointerup', event => { if (event.pointerType !== 'mouse') last = null; });
area.addEventListener('pointerleave', () => { last = null; });

// Pick the pencil up with a click, or drag it straight onto the cassette.
pencil.addEventListener('pointerdown', event => {
    event.preventDefault();
    toggle();
    if (state !== 'held') return;
    holdAt(event.clientX, event.clientY);
    pencil.setPointerCapture(event.pointerId);
});
pencil.addEventListener('pointerup', event => {
    if (state === 'held' && overCassette(event)) setState(sideAt(event));
});

// Keyboard: Enter on the pencil, Enter on a reel hole, arrows to crank, Escape to put it down.
pencil.addEventListener('click', event => {
    if (event.detail !== 0) return;
    toggle();
    const box = pencil.getBoundingClientRect();
    if (state === 'held') holdAt(box.left + box.width / 2, box.top);
});
const steps = { ArrowRight: 30, ArrowUp: 30, ArrowLeft: -30, ArrowDown: -30 };
for (const [side, reel] of Object.entries(tape.reels)) {
    reel.hole.addEventListener('click', event => {
        if (event.detail === 0 && state !== 'rest') setState(side);
    });
    reel.hole.addEventListener('keydown', event => {
        if (state !== side || !steps[event.key]) return;
        event.preventDefault();
        turn(steps[event.key]);
    });
}
deck.addEventListener('keydown', event => {
    if (event.key !== 'Escape' || state === 'rest') return;
    setState('rest');
    pencil.focus();
});
setState('rest');

// The cassette names its recording. Loading opens the audio device, which blocks, so wait for idle.
if (cassette.dataset.tape) {
    (window.requestIdleCallback ?? setTimeout)(() => {
        loadTape(cassette.dataset.tape, tape.at).then(loaded => {
            audio = loaded;
            tape.seconds = loaded.seconds;
            if (cranking()) audio.resume();
            else audio.suspend();
        }, error => console.warn('Tape audio unavailable:', error));
    });
}
