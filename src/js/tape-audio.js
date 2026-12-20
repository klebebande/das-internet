// Audio for cassettes: one AudioContext per page, and a tape head per loaded recording.
const HEAD = new URL('tape-head.js', import.meta.url);
export const MIN_TAPE_SECONDS = 14;
let context = null;
let opening = null;

// Opening the audio device blocks the main thread for ~400 ms, so call this while the page idles.
// The context stays suspended until resume() runs inside a click or key press, as browsers require.
export function openAudio() {
    opening ??= (async () => {
        // iPhones mute Web Audio with the silent switch unless the page declares media playback (Safari 17+).
        if (navigator.audioSession) navigator.audioSession.type = 'playback';
        context = new AudioContext();
        await context.audioWorklet.addModule(HEAD);
    })();
    return opening;
}

// shortcut: short recordings repeat along a 14 s tape so a test clip has room to scrub; EPs are long enough.
function fillTape(clip, rate) {
    const gap = Math.round(rate * .6);
    const tape = new Float32Array(Math.max(clip.length, Math.ceil(rate * MIN_TAPE_SECONDS)));
    for (let at = 0; at < tape.length; at += clip.length + gap) tape.set(clip.subarray(0, tape.length - at), at);
    return tape;
}

// Puts a recording on a tape head, starting at a share of the tape (0 to 1).
export async function loadTape(url, at = 0) {
    await openAudio();
    const recording = await context.decodeAudioData(await (await fetch(url)).arrayBuffer());
    const samples = fillTape(recording.getChannelData(0), context.sampleRate);
    const seconds = samples.length / context.sampleRate;
    const head = new AudioWorkletNode(context, 'tape-head', { outputChannelCount: [1] });
    // Transferred, not copied: an EP is large.
    head.port.postMessage({ samples, at }, [samples.buffer]);
    head.connect(context.destination);
    // The head needs the reel's speed, not only its position: pointer events arrive ~60 times a second,
    // and chasing positions alone makes even a steady crank wobble at that rate.
    let lastAt = at;
    let lastTime = performance.now();
    let speed = 0; // tape seconds per second: 1 plays at normal pitch
    return {
        seconds,
        seek(share) {
            const now = performance.now();
            const elapsed = Math.max(1, now - lastTime) / 1000;
            speed += ((share - lastAt) * seconds / elapsed - speed) * Math.min(1, elapsed / .06);
            lastAt = share;
            lastTime = now;
            head.port.postMessage({ at: share, speed });
        },
        resume: () => context.resume(),
        // A suspended context stops rendering, so a put-down pencil costs no battery.
        suspend: () => context.suspend()
    };
}
