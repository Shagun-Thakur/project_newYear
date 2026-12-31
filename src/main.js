import { ASSET_MANIFEST, preloadImages } from './assets/manifest.js';
import { createSnowfall } from './vfx/snowfall.js';
import { ParticleFX } from './vfx/effects.js';

const backdrop = document.getElementById('scene-backdrop');
const pipEl = document.getElementById('char-pip');
const frostyEl = document.getElementById('char-frosty');
const twinkleEl = document.getElementById('char-twinkle');

const iconMusic = document.getElementById('icon-music');
const iconSfx = document.getElementById('icon-sfx');
const btnMusic = document.getElementById('btn-music');
const btnSfx = document.getElementById('btn-sfx');
const btnJoin = document.getElementById('btn-join');

const dialoguePanel = document.getElementById('dialogue-panel');
const dialoguePortrait = document.getElementById('dialogue-portrait');
const dialogueSpeaker = document.getElementById('dialogue-speaker');
const dialogueText = document.getElementById('dialogue-text');

// Bind Asset Bible assets
backdrop.src = ASSET_MANIFEST.environments['ENV-OPN-01'];
pipEl.src = ASSET_MANIFEST.characters.pip.idle;
frostyEl.src = ASSET_MANIFEST.characters.frosty.idle;
twinkleEl.src = ASSET_MANIFEST.characters.twinkle.idle;

iconMusic.src = ASSET_MANIFEST.icons.musicOn;
iconSfx.src = ASSET_MANIFEST.icons.soundOn;

// Preload dialogue expressions & portraits
preloadImages([
  ASSET_MANIFEST.characters.frosty.talking,
  ASSET_MANIFEST.characters.frosty.portrait,
  ASSET_MANIFEST.characters.pip.taunting,
  ASSET_MANIFEST.characters.pip.portrait,
  ASSET_MANIFEST.characters.twinkle.celebrating,
  ASSET_MANIFEST.characters.twinkle.portrait,
]);

// Initialize Canvas VFX
createSnowfall(document.getElementById('snowfall-canvas'));
const fx = new ParticleFX(document.getElementById('fx-canvas'));

let sfxEnabled = true;
let musicEnabled = false;

btnSfx.addEventListener('click', () => {
  sfxEnabled = !sfxEnabled;
  iconSfx.src = sfxEnabled ? ASSET_MANIFEST.icons.soundOn : ASSET_MANIFEST.icons.soundOff;
  btnSfx.classList.toggle('is-muted', !sfxEnabled);
});

btnMusic.addEventListener('click', () => {
  musicEnabled = !musicEnabled;
  btnMusic.classList.toggle('is-muted', !musicEnabled);
});

const SAMPLE_LINES = {
  frosty: {
    speaker: 'Frosty — Event Manager',
    line: 'I HAVE A PLAN! I THINK! Welcome to Frostville!',
    sprite: ASSET_MANIFEST.characters.frosty.talking,
    portrait: ASSET_MANIFEST.characters.frosty.portrait,
    el: frostyEl,
    idle: ASSET_MANIFEST.characters.frosty.idle,
  },
  pip: {
    speaker: 'Pip — Snowball Champion',
    line: 'Rules are just suggestions! Ready to lose a snowball fight?',
    sprite: ASSET_MANIFEST.characters.pip.taunting,
    portrait: ASSET_MANIFEST.characters.pip.portrait,
    el: pipEl,
    idle: ASSET_MANIFEST.characters.pip.idle,
  },
  twinkle: {
    speaker: 'Twinkle — Celebration Specialist',
    line: 'More happiness! LESS BORING! 2027 is going to be AMAZING!',
    sprite: ASSET_MANIFEST.characters.twinkle.celebrating,
    portrait: ASSET_MANIFEST.characters.twinkle.portrait,
    el: twinkleEl,
    idle: ASSET_MANIFEST.characters.twinkle.idle,
  },
};

function showCharacterLine(key, rect) {
  const data = SAMPLE_LINES[key];
  if (!data) return;

  // Reset all characters to idle first, then swap active character to expression pose
  frostyEl.src = ASSET_MANIFEST.characters.frosty.idle;
  pipEl.src = ASSET_MANIFEST.characters.pip.idle;
  twinkleEl.src = ASSET_MANIFEST.characters.twinkle.idle;
  data.el.src = data.sprite;

  dialoguePortrait.src = data.portrait;
  dialogueSpeaker.textContent = data.speaker;
  dialogueText.textContent = data.line;
  dialoguePanel.hidden = false;

  if (rect) {
    fx.spawnSparkles(rect.left + rect.width / 2, rect.top + rect.height * 0.35, 16);
  }
}

document.querySelectorAll('.char-slot').forEach((slot) => {
  slot.addEventListener('click', () => {
    const key = slot.dataset.char;
    showCharacterLine(key, slot.getBoundingClientRect());
  });
});

btnJoin.addEventListener('click', (e) => {
  const r = e.currentTarget.getBoundingClientRect();
  fx.spawnConfetti(r.left + r.width / 2, r.top, 34);
  showCharacterLine('frosty', frostyEl.getBoundingClientRect());
});
