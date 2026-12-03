const app = document.querySelector('.respiro');
const find = selector => app.querySelector(selector);
const track = find('.track');
const orbit = find('.orbit');
const marker = find('.orbit-marker');
const sides = [...orbit.querySelectorAll('.orbit-label')];
const squarePhases = sides.map(side => side.textContent.trim());
const action = find('.action');
const video = find('.breathing-video');
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
let videoActive = false;
let soundEnabled = true;
const soundButton = find('.toggle-audio');
const volumeControl = find('.audio-volume');
function syncSound() {
    video.muted = !soundEnabled || Number(volumeControl.value) === 0;
    video.volume = Number(volumeControl.value);
    soundButton.setAttribute('aria-pressed', String(!video.muted));
    soundButton.textContent = video.muted ? 'Sonido silenciado' : 'Sonido activado';
}
soundButton.addEventListener('click', () => {
    soundEnabled = !soundEnabled;
    if (soundEnabled && Number(volumeControl.value) === 0) volumeControl.value = '0.7';
    syncSound();
});
volumeControl.addEventListener('input', () => {
    soundEnabled = Number(volumeControl.value) > 0;
    syncSound();
});
syncSound();

function updateVideoCue() {
    if (!videoActive || !running) return;
    const nextPhase = video.currentTime < 3.5 ? 0 : 1;
    if (phase === 1 && nextPhase === 0) cycles++;
    phase = nextPhase;
    track.dataset.resting = 'false';
    track.dataset.expanded = String(phase === 0);
    find('.cue-label').textContent = phase === 0 ? 'Inhalá' : 'Exhalá';
}

function stopVideo() {
    videoActive = false;
    video.pause();
    if (video.readyState) video.currentTime = 0;
    track.classList.remove('video-active');
}

video.addEventListener('timeupdate', updateVideoCue);
video.addEventListener('error', () => {
    const resume = running && videoActive;
    stopVideo();
    if (resume) { phase = 0; showPhase(); }
});
video.addEventListener('loadeddata', () => {
    if (running && mode === 'gentle' && !videoActive && !reducedMotion.matches) {
        stopBreathing();
        startBreathing();
    }
});
document.addEventListener('visibilitychange', () => {
    if (document.hidden && running) stopBreathing();
});
window.addEventListener('pagehide', stopBreathing);
reducedMotion.addEventListener('change', () => {
    if (running) stopBreathing();
});
const storageKey = '1respiro.preferredRhythm';
const encouragements = ['Seguí así, a tu ritmo.', 'Si querés, aflojá los hombros.', 'Tomate el tiempo que necesites.'];
const groundingPrompts = [
    'Buscá algo que puedas ver y nombralo para vos.',
    'Ahora elegí otra cosa que puedas ver.',
    'Buscá una tercera cosa. Tomate el tiempo que quieras.'
];

let mode = 'gentle';
let running = false;
let phase = 0;
let cycles = 0;
let timer;
let groundingStep = 0;

try {
    if (localStorage.getItem(storageKey) === 'square') mode = 'square';
} catch {
    // La práctica sigue disponible con el almacenamiento bloqueado.
}

function showMode() {
    for (const button of app.querySelectorAll('[data-mode]')) {
        button.setAttribute('aria-pressed', String(button.dataset.mode === mode));
    }
    orbit.classList.toggle('square-orbit', mode === 'square');
    sides.forEach(side => { side.hidden = mode !== 'square'; });
    track.style.setProperty('--phase-duration', mode === 'square' ? '4s' : '5s');
    track.classList.toggle('video-mode', mode === 'gentle' && !reducedMotion.matches);
    find('.audio-controls').hidden = mode !== 'gentle' || reducedMotion.matches;
    find('.hint').textContent = mode === 'square'
        ? 'Inhalá, sostené, exhalá y sostené. Cuatro segundos por fase.'
        : 'Inhalá cuando los brazos suben. Exhalá cuando bajan.';
}

function showPhase() {
    const square = mode === 'square';
    const duration = square ? 4 : 5;
    const phases = square ? squarePhases : ['Inhalá', 'Exhalá'];
    track.dataset.resting = 'false';
    track.dataset.expanded = String(phase === 0 || (square && phase === 1));
    find('.cue-label').textContent = phases[phase];
    find('.beat').textContent = square ? '1' : '';
    find('.encouragement').textContent = phase === 0 && cycles > 0 && cycles % 4 === 0
        ? encouragements[(cycles / 4 - 1) % encouragements.length] : '';

    sides.forEach((side, index) => side.classList.toggle('active', square && index === phase));
    marker.hidden = !square;
    if (square) {
        marker.style.setProperty('--from', (phase * 25) + '%');
        marker.style.setProperty('--to', ((phase + 1) * 25) + '%');
        marker.classList.remove('moving');
        void marker.offsetWidth;
        marker.classList.add('moving');
    }

    const started = performance.now();
    function tick() {
        const seconds = Math.floor((performance.now() - started) / 1000);
        if (seconds >= duration) {
            phase = (phase + 1) % phases.length;
            if (phase === 0) cycles++;
            showPhase();
            return;
        }
        if (square) find('.beat').textContent = String(seconds + 1);
        const nextSecond = square ? seconds + 1 : duration;
        timer = setTimeout(tick, Math.max(1, started + nextSecond * 1000 - performance.now()));
    }
    timer = setTimeout(tick, square ? 1000 : duration * 1000);
}

function stopBreathing() {
    clearTimeout(timer);
    stopVideo();
    running = false;
    phase = 0;
    cycles = 0;
    track.dataset.resting = 'true';
    track.dataset.expanded = 'false';
    marker.hidden = true;
    marker.classList.remove('moving');
    sides.forEach(side => side.classList.remove('active'));
    find('.beat').textContent = '';
    find('.cue-label').textContent = 'A tu ritmo';
    find('.encouragement').textContent = '';
    find('.hint').hidden = false;
    action.textContent = 'Respirá';
    action.classList.remove('stop');
}

function startBreathing() {
    running = true;
    find('.hint').hidden = true;
    find('.save-status').textContent = '';
    action.textContent = 'Detener';
    action.classList.add('stop');
    if (mode === 'gentle' && !reducedMotion.matches && video.readyState >= 2 && !video.error) {
        videoActive = true;
        syncSound();
        video.currentTime = 0;
        track.classList.add('video-active');
        updateVideoCue();
        video.play().catch(() => {
            if (!videoActive || !running) return;
            stopVideo();
            phase = 0;
            showPhase();
        });
        return;
    }
    showPhase();
}

function setGuide(grounding) {
    stopBreathing();
    app.dataset.guide = grounding ? 'grounding' : 'breathing';
    find('.cue').hidden = grounding;
    orbit.hidden = grounding;
    find('.grounding-cue').hidden = !grounding;
    find('.modes').disabled = grounding;
    find('.audio-controls').hidden = grounding || mode !== 'gentle' || reducedMotion.matches;
    find('.save-pause').hidden = grounding;
    find('.end-guide').hidden = !grounding;
    find('.hint').hidden = grounding;
    find('.save-status').textContent = '';
    find('.switch-guide').textContent = grounding ? 'Volver a respirar' : 'Prefiero otra guía';
    if (grounding) {
        groundingStep = 0;
        showGroundingStep();
        find('.grounding-cue h2').focus({ preventScroll: true });
    } else {
        action.focus({ preventScroll: true });
    }
}

function showGroundingStep() {
    const done = groundingStep === groundingPrompts.length;
    find('.grounding-count').textContent = done ? '3 de 3' : (groundingStep + 1) + ' de 3';
    find('.grounding-prompt').textContent = done ? 'Ya nombraste tres cosas a tu alrededor.' : groundingPrompts[groundingStep];
    find('.end-guide').hidden = done;
    action.textContent = done ? 'Terminar' : 'Ya la encontré';
}

action.addEventListener('click', () => {
    if (app.dataset.guide === 'grounding') {
        if (groundingStep === groundingPrompts.length) setGuide(false);
        else { groundingStep++; showGroundingStep(); }
    } else if (running) stopBreathing();
    else startBreathing();
});

for (const button of app.querySelectorAll('[data-mode]')) {
    button.addEventListener('click', () => {
        if (mode === button.dataset.mode) return;
        const resume = running;
        stopBreathing();
        mode = button.dataset.mode;
        find('.save-status').textContent = '';
        showMode();
        if (resume) {
            // Pintar el nivel vacío antes de arrancar la nueva transición.
            void find('.breath-fill').getBoundingClientRect();
            startBreathing();
        }
    });
}

find('.switch-guide').addEventListener('click', () => {
    if (app.dataset.guide === 'grounding') { setGuide(false); startBreathing(); }
    else setGuide(true);
});
find('.end-guide').addEventListener('click', () => setGuide(false));
let saveNoticeTimer;
find('.save-pause').addEventListener('click', () => {
    clearTimeout(saveNoticeTimer);
    try {
        localStorage.setItem(storageKey, mode);
        const name = mode === 'square' ? 'Cuadrada' : 'Sin pausas';
        find('.save-status').textContent = 'Pausa guardada · ' + name;
    } catch {
        find('.save-status').textContent = 'Este navegador no pudo guardar el ritmo en el dispositivo.';
    }
    saveNoticeTimer = setTimeout(() => { find('.save-status').textContent = ''; }, 5000);
});
showMode();

const offlineStatus = find('.offline-status');
if ('serviceWorker' in navigator) {
    navigator.serviceWorker.register('pause-worker.js').then(async registration => {
        const worker = registration.installing;
        worker?.addEventListener('statechange', () => {
            if (worker.state === 'redundant' && !registration.active) {
                offlineStatus.textContent = 'No se pudo preparar el acceso sin conexión. Volvé a abrir la app con internet.';
            }
        });
        await navigator.serviceWorker.ready;
        offlineStatus.textContent = 'Lista para volver a abrir en este dispositivo sin conexión.';
    }).catch(() => {
        offlineStatus.textContent = 'El navegador no pudo preparar el acceso sin conexión.';
    });
} else {
    offlineStatus.textContent = 'Para usarla sin conexión, abrila con HTTPS en un navegador compatible.';
}

let installPrompt;
const install = find('.install');
window.addEventListener('beforeinstallprompt', event => {
    event.preventDefault();
    installPrompt = event;
    install.hidden = false;
    find('.install-hint').hidden = true;
});
install.addEventListener('click', async () => {
    if (!installPrompt) return;
    const prompt = installPrompt;
    installPrompt = null;
    install.hidden = true;
    try { await prompt.prompt(); await prompt.userChoice; }
    finally { find('.install-hint').hidden = matchMedia('(display-mode: standalone)').matches; }
});
window.addEventListener('appinstalled', () => {
    installPrompt = null;
    install.hidden = true;
    find('.install-hint').hidden = true;
});
if (matchMedia('(display-mode: standalone)').matches) find('.install-hint').hidden = true;
