// Tape head: reads the recording at the speed and direction the reel moves, like scrubbing real tape.
// Faster is higher, backwards plays reversed, slow tape sounds dull, and a stopping reel slurs to silence.
const TWO_PI = 2 * Math.PI;
const DRIVE = 1.6;
const SATURATION = Math.tanh(DRIVE);

class TapeHead extends AudioWorkletProcessor {
    constructor() {
        super();
        this.samples = new Float32Array(0);
        this.position = 0;
        this.target = 0;
        this.speed = 0;
        this.tone = 0;
        // Messages: { samples, at } loads a recording, { at } moves the reel to a share of the tape.
        this.port.onmessage = ({ data }) => {
            if (data.samples) this.samples = data.samples;
            this.target = data.at * (this.samples.length - 1);
            if (data.samples) this.position = this.target;
        };
    }

    process(inputs, [[out]]) {
        const samples = this.samples;
        const end = samples.length - 1;
        // A still reel is silent; the output buffer is already zero.
        if (end < 1 || (Math.abs(this.speed) < 1e-6 && Math.abs(this.target - this.position) < 1)) return true;
        // The head catches up with the reel in about 80 ms, with tape-like inertia.
        const follow = 1 / (sampleRate * .08);
        // Per block: wow (slow) and flutter (fast) wobble the pitch, and the head loses treble as the
        // tape slows (a one-pole low-pass from 150 Hz up to 7 kHz).
        const wobble = 1 + .006 * Math.sin(TWO_PI * .7 * currentTime) + .002 * Math.sin(TWO_PI * 9 * currentTime);
        const cutoff = 150 + 6850 * Math.min(1, Math.abs(this.speed));
        const smoothing = 1 - Math.exp(-TWO_PI * cutoff / sampleRate);
        for (let i = 0; i < out.length; i++) {
            this.speed += ((this.target - this.position) * follow - this.speed) * .0008;
            this.position = Math.min(end, Math.max(0, this.position + this.speed * wobble));
            const at = Math.floor(this.position);
            const next = samples[Math.min(at + 1, end)];
            const sample = samples[at] + (next - samples[at]) * (this.position - at);
            this.tone += (sample - this.tone) * smoothing;
            const hiss = (Math.random() - .5) * .02;
            // Soft saturation, like tape driven a little too hot.
            out[i] = Math.tanh(DRIVE * (this.tone + hiss) * Math.min(1, Math.abs(this.speed))) / SATURATION;
        }
        return true;
    }
}

registerProcessor('tape-head', TapeHead);
