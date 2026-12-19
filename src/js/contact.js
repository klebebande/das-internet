const video = document.querySelector('video');
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
let pauseTimer;

function pauseVideo() {
    clearTimeout(pauseTimer);
    video.pause();
}

function playDuringMovement() {
    if (reducedMotion.matches || document.hidden) return;
    if (video.paused) {
        // Playback may be blocked or interrupted by the pause timer.
        video.play().catch(() => {});
    }
    clearTimeout(pauseTimer);
    pauseTimer = setTimeout(pauseVideo, 100);
}

document.addEventListener('pointermove', playDuringMovement);
document.addEventListener('touchmove', playDuringMovement, { passive: true });
document.addEventListener('visibilitychange', pauseVideo);
reducedMotion.addEventListener('change', pauseVideo);
