import '../css/style.css';
import { weddingConfig as config } from './config.js';
import { initScratchCard } from './scratch-card.js';
import { initCountdown } from './countdown.js';
import { initRings } from './rings-3d.js';
import { initGallery } from './gallery.js';

const audio = document.querySelector('#background-music');
const audioControls = document.querySelector('#audio-controls');
const playButton = document.querySelector('#audio-toggle');

audio.volume = config.audio.initialVolume;
audio.loop = config.audio.loop;

let ringsStarted = false;
const loader = document.querySelector('#page-loader');
const loaderBar = document.querySelector('#loader-progress');
const loaderTrack = document.querySelector('.loader-track');
const loaderNote = document.querySelector('#loader-note');
let ringsReady = false;
let pageReady = false;
function setLoadingProgress(value, note) {
  const progress = Math.max(0, Math.min(100, Math.round(value)));
  if (loaderBar) loaderBar.style.width = `${progress}%`;
  if (loaderTrack) loaderTrack.setAttribute('aria-valuenow', String(progress));
  if (note && loaderNote) loaderNote.textContent = note;
}
function finishLoadingIfReady() {
  if (!pageReady || !ringsReady) return;
  setLoadingProgress(100, 'Your invitation is ready');
  window.setTimeout(() => loader?.classList.add('is-ready'), 220);
}
window.addEventListener('invitation:rings-ready', () => {
  ringsReady = true;
  setLoadingProgress(88, 'Polishing the golden rings');
  finishLoadingIfReady();
}, { once: true });

window.startInvitationRings = () => {
  if (ringsStarted) return;
  ringsStarted = true;
  try { initRings(config); } catch (error) {
    console.warn('3D rings are unavailable.', error);
    window.dispatchEvent(new Event('invitation:rings-ready'));
  }
};

// Warm the ring model while the envelope is on screen so it is ready when the invitation opens.
window.startInvitationRings();

function syncAudio() {
  const playing = !audio.paused;
  playButton.setAttribute('aria-label', playing ? 'Pause background music' : 'Play background music');
  playButton.setAttribute('aria-pressed', String(playing));
  playButton.classList.toggle('playing', playing);
}
playButton.addEventListener('click', () => audio.paused ? audio.play().then(syncAudio).catch(syncAudio) : (audio.pause(), syncAudio()));

audio.addEventListener('play', syncAudio); audio.addEventListener('pause', syncAudio);

for (const initialize of [
  () => initScratchCard(config),
  () => initCountdown(config),
  () => initGallery()
]) {
  try { initialize(); } catch (error) { console.warn('An invitation interaction could not initialize.', error); }
}
const [weddingYear, weddingMonth, weddingDay] = config.event.weddingDate.split('-').map(Number);
const weddingDate = new Date(Date.UTC(weddingYear, weddingMonth - 1, weddingDay, 12));
const dateParts = new Intl.DateTimeFormat('en-GB', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', timeZone: config.event.timezone }).formatToParts(weddingDate);
const part = type => dateParts.find(value => value.type === type)?.value ?? '';
document.querySelector('#header-date').textContent = `${weddingDay} · ${weddingMonth} · ${weddingYear}`;
document.querySelector('#detail-weekday').textContent = part('weekday');
document.querySelector('#detail-date').textContent = `${part('day')} ${part('month')} ${part('year')}`;
document.querySelector('#footer-date').textContent = `${weddingDay} · ${weddingMonth} · ${weddingYear}`;

const revealElements = document.querySelectorAll('.reveal');
if ('IntersectionObserver' in window) {
  const observer = new IntersectionObserver(entries => entries.forEach(entry => {
    if (entry.isIntersecting) { entry.target.classList.add('visible'); observer.unobserve(entry.target); }
  }), { threshold: 0.12 });
  revealElements.forEach(el => observer.observe(el));
} else {
  revealElements.forEach(el => el.classList.add('visible'));
}
document.body.classList.add('js-ready');

setLoadingProgress(24, 'Gathering your photographs');
const photosReady = Promise.all(config.assets.photos.map(source => new Promise(resolve => {
  const image = new Image();
  image.onload = resolve;
  image.onerror = resolve;
  image.src = source;
})));
Promise.all([photosReady, document.fonts?.ready ?? Promise.resolve()]).then(() => {
  pageReady = true;
  setLoadingProgress(72, 'Setting the invitation in place');
  finishLoadingIfReady();
});

// Do not strand visitors behind a loader if a browser blocks a remote asset or WebGL callback.
window.setTimeout(() => {
  if (loader && !loader.classList.contains('is-ready')) {
    setLoadingProgress(100, 'Your invitation is ready');
    loader.classList.add('is-ready');
  }
}, 18000);

