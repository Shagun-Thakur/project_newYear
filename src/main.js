import { ASSET_MANIFEST, preloadImages } from './assets/manifest.js';
import { createSnowfall } from './vfx/snowfall.js';
import { ParticleFX } from './vfx/effects.js';
import { SoundManager } from './audio/soundManager.js';
import { TTSManager } from './audio/ttsManager.js';
import { SnowballGame } from './game/snowballGame.js';
import { pickRandomFortune, renderGreetingCard } from './card/greetingCard.js';

/**
 * Visitor Journey State Machine:
 * opening -> name -> intro -> game -> smash2026 -> rave -> card
 */

const state = {
  scene: 'opening',
  visitorName: 'Friend',
  score: 0,
  hits: 0,
  misses: 0,
  introStep: 0,
  smashTaps: 0,
  cardFortune: null,
  cardBlob: null,
  cardObjectUrl: '',
  cardRenderId: 0,
  celebrationTimers: [],
};

// Elements
const stageEl = document.querySelector('.scene-stage');
const backdrop = document.getElementById('scene-backdrop');
const arenaCanvas = document.getElementById('arena-canvas');
const titleBlock = document.getElementById('title-block');
const charsLayer = document.getElementById('characters-layer');
const pipEl = document.getElementById('char-pip');
const frostyEl = document.getElementById('char-frosty');
const twinkleEl = document.getElementById('char-twinkle');
const discoLights = document.getElementById('disco-lights');
const gameOverBanner = document.getElementById('game-over-banner');
const smashStage = document.getElementById('smash-2026-stage');
const smashBtn = document.getElementById('smash-2026-btn');
const smashCracks = document.getElementById('smash-cracks');
const smashTapsLeft = document.getElementById('smash-taps-left');
const celebrationBanner = document.getElementById('celebration-banner');

const hudScorePill = document.getElementById('hud-score-pill');
const hudTimePill = document.getElementById('hud-time-pill');
const hudScore = document.getElementById('hud-score');
const hudTime = document.getElementById('hud-time');

const nameCard = document.getElementById('name-card');
const nameForm = document.getElementById('name-form');
const nameInput = document.getElementById('visitor-name-input');

const cardView = document.getElementById('greeting-card-view');
const cardPreviewImg = document.getElementById('card-preview-img');
const btnSaveCard = document.getElementById('btn-save-card');
const btnShareCard = document.getElementById('btn-share-card');
const btnPlayAgain = document.getElementById('btn-play-again');
const shareStatus = document.getElementById('share-status');

const bottomDock = document.getElementById('bottom-dock');
const dialoguePanel = document.getElementById('dialogue-panel');
const dialoguePortrait = document.getElementById('dialogue-portrait');
const dialogueSpeaker = document.getElementById('dialogue-speaker');
const dialogueText = document.getElementById('dialogue-text');
const primaryCta = document.getElementById('btn-primary-cta');

const btnTts = document.getElementById('btn-tts');
const btnMusic = document.getElementById('btn-music');
const btnSfx = document.getElementById('btn-sfx');
const iconTts = document.getElementById('icon-tts');
const iconMusic = document.getElementById('icon-music');
const iconSfx = document.getElementById('icon-sfx');

// Bind initial assets & icons
backdrop.src = ASSET_MANIFEST.environments['ENV-OPN-01'];
pipEl.src = ASSET_MANIFEST.characters.pip.idle;
frostyEl.src = ASSET_MANIFEST.characters.frosty.idle;
twinkleEl.src = ASSET_MANIFEST.characters.twinkle.idle;

iconTts.src = ASSET_MANIFEST.icons.speechOn;
iconMusic.src = ASSET_MANIFEST.icons.musicOn;
iconSfx.src = ASSET_MANIFEST.icons.soundOn;
document.getElementById('icon-trophy').src = ASSET_MANIFEST.icons.trophy;
document.getElementById('icon-timer').src = ASSET_MANIFEST.icons.timer;
document.getElementById('icon-download').src = ASSET_MANIFEST.icons.download;
document.getElementById('icon-share').src = ASSET_MANIFEST.icons.share;

preloadImages([
  ASSET_MANIFEST.environments['ENV-ARN-01'],
  ASSET_MANIFEST.characters.frosty.talking,
  ASSET_MANIFEST.characters.frosty.portrait,
  ASSET_MANIFEST.characters.pip.taunting,
  ASSET_MANIFEST.characters.pip.portrait,
  ASSET_MANIFEST.characters.twinkle.celebrating,
  ASSET_MANIFEST.characters.twinkle.portrait,
  ASSET_MANIFEST.props['PRP-GFT-01'],
  ASSET_MANIFEST.props['PRP-STR-01'],
]);

createSnowfall(document.getElementById('snowfall-canvas'));
const fx = new ParticleFX(document.getElementById('fx-canvas'));
const sound = new SoundManager();
const tts = new TTSManager();

const snowballGame = new SnowballGame(arenaCanvas, {
  sound,
  onHudUpdate: ({ score, timeLeft }) => {
    hudScore.textContent = score;
    hudTime.textContent = timeLeft;
  },
  onPanicMode: () => {
    tts.speak('pip', 'FIVE SECONDS! PANIC!!', null, 'pip_panic');
  },
  onComplete: ({ score, hits, misses }) => {
    state.score = score;
    state.hits = hits;
    state.misses = misses;
    goToScene('smash2026');
  },
});
snowballGame.loadSprites();

btnTts.addEventListener('click', () => {
  tts.unlock();
  const next = !tts.enabled;
  tts.setEnabled(next);
  iconTts.src = next ? ASSET_MANIFEST.icons.speechOn : ASSET_MANIFEST.icons.speechOff;
  btnTts.classList.toggle('is-muted', !next);
});

btnMusic.addEventListener('click', () => {
  sound.unlock();
  tts.unlock();
  const next = !sound.musicEnabled;
  sound.setMusic(next);
  btnMusic.classList.toggle('is-muted', !next);
});

btnSfx.addEventListener('click', () => {
  sound.unlock();
  tts.unlock();
  const next = !sound.sfxEnabled;
  sound.setSfx(next);
  iconSfx.src = next ? ASSET_MANIFEST.icons.soundOn : ASSET_MANIFEST.icons.soundOff;
  btnSfx.classList.toggle('is-muted', !next);
});

function clearCelebrationTimers() {
  state.celebrationTimers.forEach((id) => {
    clearTimeout(id);
    clearInterval(id);
  });
  state.celebrationTimers = [];
}

function setDialogue(speaker, text, portrait, activeCharKey, clipKey = null) {
  frostyEl.src = ASSET_MANIFEST.characters.frosty.idle;
  pipEl.src = ASSET_MANIFEST.characters.pip.idle;
  twinkleEl.src = ASSET_MANIFEST.characters.twinkle.idle;

  if (activeCharKey === 'frosty') frostyEl.src = ASSET_MANIFEST.characters.frosty.talking;
  if (activeCharKey === 'pip') pipEl.src = ASSET_MANIFEST.characters.pip.taunting;
  if (activeCharKey === 'twinkle') twinkleEl.src = ASSET_MANIFEST.characters.twinkle.celebrating;

  dialoguePortrait.src = portrait;
  dialogueSpeaker.textContent = speaker;
  dialogueText.textContent = text;
  dialoguePanel.hidden = false;

  if (activeCharKey) {
    tts.speak(activeCharKey, text, null, clipKey);
  }
}

function triggerRaveFireworks() {
  const w = window.innerWidth;
  const h = window.innerHeight;
  fx.spawnConfetti(w * 0.2, h * 0.35, 60);
  fx.spawnConfetti(w * 0.5, h * 0.25, 75);
  fx.spawnConfetti(w * 0.8, h * 0.35, 60);
  fx.spawnFirework(w * 0.22, h * 0.22, 46);
  fx.spawnFirework(w * 0.78, h * 0.22, 46);
}

function goToScene(next) {
  state.scene = next;
  snowballGame.stop();
  sound.stopDiscoBeat();
  clearCelebrationTimers();
  tts.stop();

  titleBlock.hidden = true;
  charsLayer.hidden = true;
  charsLayer.classList.remove('is-dancing', 'is-flipping');
  discoLights.hidden = true;
  arenaCanvas.hidden = true;
  gameOverBanner.hidden = true;
  smashStage.hidden = true;
  celebrationBanner.hidden = true;
  nameCard.hidden = true;
  cardView.hidden = true;
  bottomDock.hidden = true;
  dialoguePanel.hidden = true;
  primaryCta.hidden = true;
  hudScorePill.hidden = true;
  hudTimePill.hidden = true;

  if (next === 'opening') {
    backdrop.src = ASSET_MANIFEST.environments['ENV-OPN-01'];
    frostyEl.src = ASSET_MANIFEST.characters.frosty.idle;
    pipEl.src = ASSET_MANIFEST.characters.pip.idle;
    twinkleEl.src = ASSET_MANIFEST.characters.twinkle.idle;
    titleBlock.hidden = false;
    charsLayer.hidden = false;
    bottomDock.hidden = false;
    primaryCta.hidden = false;
    primaryCta.textContent = 'START ▶';
  } else if (next === 'name') {
    backdrop.src = ASSET_MANIFEST.environments['ENV-OPN-01'];
    nameCard.hidden = false;
    setTimeout(() => nameInput.focus(), 50);
  } else if (next === 'intro') {
    backdrop.src = ASSET_MANIFEST.environments['ENV-OPN-01'];
    charsLayer.hidden = false;
    bottomDock.hidden = false;
    primaryCta.hidden = false;
    state.introStep = 0;
    renderIntroStep();
  } else if (next === 'game') {
    backdrop.src = ASSET_MANIFEST.environments['ENV-ARN-01'];
    state.cardFortune = null;
    arenaCanvas.hidden = false;
    hudScorePill.hidden = false;
    hudTimePill.hidden = false;
    snowballGame.start();
  } else if (next === 'smash2026') {
    backdrop.src = ASSET_MANIFEST.environments['ENV-OPN-01'];
    state.smashTaps = 0;
    smashCracks.style.opacity = '0';
    smashTapsLeft.textContent = '5';
    gameOverBanner.hidden = false;
    smashStage.hidden = false;
    charsLayer.hidden = false;
    frostyEl.src = ASSET_MANIFEST.characters.frosty.talking;
    pipEl.src = ASSET_MANIFEST.characters.pip.taunting;
    twinkleEl.src = ASSET_MANIFEST.characters.twinkle.celebrating;
    sound.playGameOver();
  } else if (next === 'rave') {
    backdrop.src = ASSET_MANIFEST.environments['ENV-OPN-01'];
    discoLights.hidden = false;
    celebrationBanner.hidden = false;
    charsLayer.hidden = false;
    charsLayer.classList.add('is-dancing');
    frostyEl.src = ASSET_MANIFEST.characters.frosty.talking;
    pipEl.src = ASSET_MANIFEST.characters.pip.taunting;
    twinkleEl.src = ASSET_MANIFEST.characters.twinkle.celebrating;

    bottomDock.hidden = false;
    primaryCta.hidden = false;
    primaryCta.textContent = '🎁 OPEN GIFT';

    triggerRaveFireworks();
    sound.playGrandCelebration();
    sound.startDiscoBeat();
    tts.speak('excited_child', 'HAPPY NEW YEAR 2027! Have a great year ahead', null, 'celebration_2027');
  } else if (next === 'card') {
    backdrop.src = ASSET_MANIFEST.environments['ENV-OPN-01'];
    cardView.hidden = false;
    btnSaveCard.disabled = true;
    btnShareCard.disabled = true;
    state.cardBlob = null;
    if (state.cardObjectUrl) {
      URL.revokeObjectURL(state.cardObjectUrl);
      state.cardObjectUrl = '';
    }
    cardPreviewImg.removeAttribute('src');
    shareStatus.textContent = 'Developing your 2027 Party Polaroid...';

    if (!state.cardFortune) {
      state.cardFortune = pickRandomFortune();
    }
    const renderId = ++state.cardRenderId;

    (async () => {
      try {
        const canvas = await renderGreetingCard({
          name: state.visitorName,
          hits: state.hits,
          misses: state.misses,
          fortune: state.cardFortune,
        });
        if (renderId !== state.cardRenderId || state.scene !== 'card') return;

        const blob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/png'));
        if (renderId !== state.cardRenderId || state.scene !== 'card') return;
        if (!blob) throw new Error('Could not export card PNG.');

        const objUrl = URL.createObjectURL(blob);
        state.cardBlob = blob;
        state.cardObjectUrl = objUrl;
        cardPreviewImg.src = objUrl;
        btnSaveCard.disabled = false;
        btnShareCard.disabled = false;
        shareStatus.textContent = 'Ready to save or share!';
      } catch {
        if (renderId !== state.cardRenderId || state.scene !== 'card') return;
        btnSaveCard.disabled = true;
        btnShareCard.disabled = true;
        shareStatus.textContent = 'Could not generate your card PNG. Please tap AGAIN to retry.';
      }
    })();
  }
}

const WEIRD_RESOLUTIONS = [
  'eat snacks without guilt and never fold laundry on Sundays!',
  'drink water, stay weird, and ignore emails after 6 PM!',
  'dance like a penguin whenever nobody is looking!',
  'always take the extra dessert—it is 2027 law!',
];

function renderIntroStep() {
  const isBoss = /^shagun$/i.test(state.visitorName.trim());
  const line = isBoss
    ? `WAIT—THE BOSS IS HERE?! ACT NORMAL! ❄️ 🎯`
    : `Welcome, ${state.visitorName}! Tap targets to throw snowballs! ❄️ 🎯`;
  setDialogue(
    'Frosty',
    line,
    ASSET_MANIFEST.characters.frosty.portrait,
    'frosty',
    isBoss ? 'frosty_boss' : 'frosty_intro'
  );
  primaryCta.textContent = 'PLAY! ❄️ ▶';
}

// Smash 2026 Ice-Ball interaction
smashBtn.addEventListener('click', (e) => {
  if (state.scene !== 'smash2026') return;
  sound.unlock();
  tts.unlock();
  state.smashTaps += 1;
  const left = Math.max(0, 5 - state.smashTaps);
  smashTapsLeft.textContent = String(left);
  smashCracks.style.opacity = String(Math.min(1, state.smashTaps * 0.22));

  const rect = e.currentTarget.getBoundingClientRect();
  fx.spawnSparkles(rect.left + rect.width / 2, rect.top + rect.height / 2, 18);

  stageEl.classList.remove('is-shaking');
  void stageEl.offsetWidth;
  stageEl.classList.add('is-shaking');

  if (state.smashTaps < 5) {
    sound.playIceCrack(state.smashTaps);
  } else {
    goToScene('rave');
  }
});

// Interactive Disco Rave: tap anywhere for fireworks + character 360 flip
stageEl.addEventListener('pointerdown', (e) => {
  if (state.scene !== 'rave') return;
  if (e.target.closest('button')) return;
  fx.spawnFirework(e.clientX, e.clientY, 36);
  sound.playHit(true);
  charsLayer.classList.remove('is-flipping');
  void charsLayer.offsetWidth;
  charsLayer.classList.add('is-flipping');
  setTimeout(() => charsLayer.classList.remove('is-flipping'), 560);
});

primaryCta.addEventListener('click', (e) => {
  sound.unlock();
  tts.unlock();
  const r = e.currentTarget.getBoundingClientRect();
  fx.spawnSparkles(r.left + r.width / 2, r.top, 14);

  if (state.scene === 'opening') {
    goToScene('name');
  } else if (state.scene === 'intro') {
    goToScene('game');
  } else if (state.scene === 'rave') {
    goToScene('card');
  }
});

nameForm.addEventListener('submit', (e) => {
  e.preventDefault();
  sound.unlock();
  tts.unlock();
  const raw = nameInput.value.trim();
  state.visitorName = raw || 'Friend';
  goToScene('intro');
});

btnSaveCard.addEventListener('click', () => {
  if (!state.cardBlob || !state.cardObjectUrl) return;
  const a = document.createElement('a');
  a.href = state.cardObjectUrl;
  a.download = `happy-new-year-2027-${state.visitorName.toLowerCase().replace(/[^a-z0-9]+/g, '-')}.png`;
  a.click();
  shareStatus.textContent = 'Saved Polaroid PNG!';
});

btnShareCard.addEventListener('click', async () => {
  if (!state.cardBlob || !state.cardObjectUrl) return;
  const file = new File([state.cardBlob], 'happy-new-year-2027.png', { type: 'image/png' });
  if (navigator.canShare && navigator.canShare({ files: [file] })) {
    try {
      await navigator.share({
        title: 'Happy New Year 2027!',
        text: `A little New Year Polaroid for ${state.visitorName} from Shagun!`,
        files: [file],
      });
      shareStatus.textContent = 'Shared!';
      return;
    } catch {
      // Fall back to download
    }
  }
  btnSaveCard.click();
  shareStatus.textContent = 'Native sharing unavailable here — downloaded your Polaroid PNG instead!';
});

btnPlayAgain.addEventListener('click', () => {
  sound.unlock();
  tts.unlock();
  tts.stop();
  goToScene('game');
});

document.querySelectorAll('.char-slot').forEach((slot) => {
  slot.addEventListener('click', () => {
    if (state.scene !== 'opening') return;
    sound.unlock();
    tts.unlock();
    const key = slot.dataset.char;
    const rect = slot.getBoundingClientRect();
    fx.spawnSparkles(rect.left + rect.width / 2, rect.top + rect.height * 0.35, 14);
    if (key === 'frosty') {
      setDialogue('Frosty', 'I HAVE A PLAN! I THINK!', ASSET_MANIFEST.characters.frosty.portrait, 'frosty', 'frosty_plan');
    } else if (key === 'pip') {
      setDialogue('Pip', 'Rules are just suggestions!', ASSET_MANIFEST.characters.pip.portrait, 'pip', 'pip_rules');
    } else {
      setDialogue('Twinkle', 'More happiness! LESS BORING!', ASSET_MANIFEST.characters.twinkle.portrait, 'twinkle', 'twinkle_happy');
    }
  });
});

goToScene('opening');
