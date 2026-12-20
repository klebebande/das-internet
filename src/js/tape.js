// One cassette: how much tape sits on each reel, and its drawing.
// The pencil winds it by hand. A walkman can later wind it at play speed through the same wind().
const SIDES = ['left', 'right'];
const HUB = 21; // radius of an empty reel (just the hub), in SVG units
const FULL = 56; // radius of a full reel
// One turn of a mid-sized reel passes about 1.4 s of tape, so a calm crank plays at normal pitch.
const SECONDS_PER_TURN = 1.4;

// Tape area is conserved between the reels.
const radius = share => Math.sqrt(HUB ** 2 + share * (FULL ** 2 - HUB ** 2));
const other = side => side === 'left' ? 'right' : 'left';

// el is a .cassette holding the SVG (.pack, .hub, .tape-line) and the .hole buttons.
// seconds is the tape length, updated once the recording is loaded.
export function makeTape(el, seconds = 14) {
    const reels = {};
    for (const side of SIDES) {
        const pack = el.querySelector('.pack.' + side);
        reels[side] = {
            pack,
            hub: el.querySelector('.hub.' + side),
            hole: el.querySelector('.hole.' + side),
            x: pack.cx.baseVal.value,
            y: pack.cy.baseVal.value,
            angle: 0
        };
    }
    const line = el.querySelector('.tape-line').points;

    const tape = {
        el,
        reels,
        seconds,
        at: 0, // share of the tape on the right reel; a fresh tape sits on the left
        share: side => side === 'right' ? tape.at : 1 - tape.at,

        // Seconds of tape that turning a reel by this many degrees moves. Fuller reels move more.
        secondsFor(side, degrees) {
            return degrees / 360 * SECONDS_PER_TURN * radius(tape.share(side)) / radius(.5);
        },

        // Winds seconds of tape onto a reel (negative unwinds). Returns false at either end.
        wind(side, secs) {
            const before = tape.share(side);
            const after = Math.min(1, Math.max(0, before + secs / tape.seconds));
            if (after === before) return false;
            // Both reels pass the same length of tape, so each turns by length / its own radius.
            const length = (after - before) * tape.seconds / SECONDS_PER_TURN * 360 * radius(.5);
            reels[side].angle += length / radius(before);
            reels[other(side)].angle += length / radius(1 - before);
            tape.at = side === 'right' ? after : 1 - after;
            tape.draw();
            return true;
        },

        draw() {
            for (const side of SIDES) {
                const reel = reels[side];
                reel.hub.setAttribute('transform', `translate(${reel.x} ${reel.y}) rotate(${reel.angle})`);
                reel.pack.setAttribute('r', radius(tape.share(side)));
            }
            // The tape leaves both packs at the bottom; the rollers in between stay put.
            line.getItem(0).y = reels.left.y + radius(tape.share('left'));
            line.getItem(line.numberOfItems - 1).y = reels.right.y + radius(tape.share('right'));
        }
    };
    tape.draw();
    return tape;
}
