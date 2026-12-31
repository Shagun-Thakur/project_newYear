import { ASSET_MANIFEST, preloadImages } from './assets/manifest.js';
import { createSnowfall } from './vfx/snowfall.js';
import { ParticleFX } from './vfx/effects.js';
import { SoundManager } from './audio/soundManager.js';
import { SnowballGame } from './game/snowballGame.js';
import { renderGreetingCard } from './card/greetingCard.js';

/**
 * Visitor Journey State Machine:
 * opening -> name -> intro -> game -> award -> finale -> card
 */

const state = {
  scene: 'opening',
  visitorName: 'Friend',
  score: 0,
  hits: 0,
  misses: 0,
  introStep: 0,
  cardBlob: null,
  cardDataUrl: '',
};

// Elements
const backdrop = document.getElementById('scene-backdrop');
const arenaCanvas = document.getElementById('arena-canvas');
const titleBlock = document.getElementById('title-block');
const charsLayer = document.getElementById('characters-layer');
const pipEl = document.getElementById('char-pip');
const frostyEl = document.getElementById('char-frosty');
const twinkleEl = document.getElementById('char-twinkle');
const giantGag = document.getElementById('giant-snowball-gag');
const gagFrosty = document.getElementById('gag-frosty');

const hudScorePill = document.getElementById('hud-score-pill');
const hudTimePill = document.getElementById('hud-time-pill');
const hudScore = document.getElementById('hud-score');
const hudTime = document.getElementById('hud-time');

const nameCard = document.getElementById('name-card');
const nameForm = document.getElementById('name-form');
const nameInput = document.getElementById('visitor-name-input');
const awardCard = document.getElementById('award-card');
const awardTitleEl = document.getElementById('award-title');
const awardWishEl = document.getElementById('award-wish');
const btnToFinale = document.getElementById('btn-to-finale');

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

const btnMusic = document.getElementById('btn-music');
const btnSfx = document.getElementById('btn-sfx');
const iconMusic = document.getElementById('icon-music');
const iconSfx = document.getElementById('icon-sfx');

// Bind initial assets & icons
backdrop.src = ASSET_MANIFEST.environments['ENV-OPN-01'];
pipEl.src = ASSET_MANIFEST.characters.pip.idle;
frostyEl.src = ASSET_MANIFEST.characters.frosty.idle;
twinkleEl.src = ASSET_MANIFEST.characters.twinkle.idle;
gagFrosty.src = ASSET_MANIFEST.characters.frosty.portrait;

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

const snowballGame = new SnowballGame(arenaCanvas, {
  sound,
  onHudUpdate: ({ score, timeLeft }) => {
    hudScore.textContent = score;
    hudTime.textContent = timeLeft;
  },
  onComplete: ({ score, hits, misses }) => {
    state.score = score;
    state.hits = hits;
    state.misses = misses;
    goToScene('award');
  },
});
snowballGame.loadSprites();

// Audio toggles (no autoplay)
btnSfx.addEventListener('click', () => {
  sound.unlock();
  const next = !sound.sfxEnabled;
  sound.setSfx(next);
  iconSfx.src = next ? ASSET_MANIFEST.icons.soundOn : ASSET_MANIFEST.icons.soundOff;
  btnSfx.classList.toggle('is-muted', !next);
});

btnMusic.addEventListener('click', () => {
  sound.unlock();
  const next = !sound.musicEnabled;
  sound.setMusic(next);
  btnMusic.classList.toggle('is-muted', !next);
});

function setDialogue(speaker, text, portrait, activeCharKey) {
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
}

function getAwardForScore(score) {
  if (score >= 280) {
    return {
      title: 'Grand Frostville Champion',
      wish: `What an unforgettable aim, ${state.visitorName}! May 2027 bring you bold adventures, big laughs, and bright victories.`,
    };
  }
  if (score >= 160) {
    return {
      title: 'Golden Snowball Ace',
      wish: `Way to light up Frostville, ${state.visitorName}! Wishing you a joyful, sparkling 2027 filled with warm moments.`,
    };
  }
  return {
    title: 'Official Frostville Party Star',
    wish: `You brought the cheer to Frostville, ${state.visitorName}! May your 2027 be cozy, playful, and full of happy surprises.`,
  };
}

function goToScene(next) {
  state.scene = next;
  snowballGame.stop();

  // Reset visibility
  titleBlock.hidden = true;
  charsLayer.hidden = true;
  arenaCanvas.hidden = true;
  giantGag.hidden = true;
  nameCard.hidden = true;
  awardCard.hidden = true;
  cardView.hidden = true;
  bottomDock.hidden = true;
  dialoguePanel.hidden = true;
  primaryCta.hidden = true;
  hudScorePill.hidden = true;
  hudTimePill.hidden = true;

  if (next === 'opening') {
    backdrop.src = ASSET_MANIFEST.environments['ENV-OPN-01'];
    titleBlock.hidden = false;
    charsLayer.hidden = false;
    bottomDock.hidden = false;
    primaryCta.hidden = false;
    primaryCta.textContent = 'JOIN THE PARTY!';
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
    arenaCanvas.hidden = false;
    hudScorePill.hidden = false;
    hudTimePill.hidden = false;
    snowballGame.start();
  } else if (next === 'award') {
    backdrop.src = ASSET_MANIFEST.environments['ENV-OPN-01'];
    const award = getAwardForScore(state.score);
    awardTitleEl.textContent = `${award.title} (${state.score} pts)`;
    awardWishEl.textContent = award.wish;
    awardCard.hidden = false;
    fx.spawnConfetti(window.innerWidth * 0.5, window.innerHeight * 0.3, 42);
    sound.playFanfare();
  } else if (next === 'finale') {
    backdrop.src = ASSET_MANIFEST.environments['ENV-OPN-01'];
    giantGag.hidden = false;
    bottomDock.hidden = false;
    primaryCta.hidden = false;
    primaryCta.textContent = 'OPEN MY 2027 CARD';
    setDialogue(
      'Frosty & Twinkle',
      `Well... that giant snowball was NOT in the budget! HAPPY NEW YEAR 2027, ${state.visitorName}!`,
      ASSET_MANIFEST.characters.twinkle.portrait,
      'twinkle'
    );
    fx.spawnConfetti(window.innerWidth * 0.5, window.innerHeight * 0.25, 50);
    fx.spawnSparkles(window.innerWidth * 0.3, window.innerHeight * 0.3, 20);
    fx.spawnSparkles(window.innerWidth * 0.7, window.innerHeight * 0.3, 20);
  } else if (next === 'card') {
    backdrop.src = ASSET_MANIFEST.environments['ENV-OPN-01'];
    cardView.hidden = false;
    shareStatus.textContent = 'Generating your 1200×800 keepsake card...';
    const award = getAwardForScore(state.score);
    renderGreetingCard({
      name: state.visitorName,
      awardTitle: award.title,
      wish: award.wish,
      score: state.score,
    }).then((canvas) => {
      state.cardDataUrl = canvas.toDataURL('image/png');
      cardPreviewImg.src = state.cardDataUrl;
      canvas.toBlob((blob) => {
        state.cardBlob = blob;
        shareStatus.textContent = 'Ready to save or share!';
      }, 'image/png');
    });
  }
}

function renderIntroStep() {
  if (state.introStep === 0) {
    setDialogue(
      'Frosty — Event Manager',
      `STOP EVERYTHING! Welcome to Frostville, ${state.visitorName}! I have organised everything. What could possibly go wrong?`,
      ASSET_MANIFEST.characters.frosty.portrait,
      'frosty'
    );
    primaryCta.textContent = 'CONTINUE';
  } else {
    setDialogue(
      'Pip — Snowball Champion',
      `Rules are just suggestions, ${state.visitorName}! Hit as many targets as you can in 40 seconds!`,
      ASSET_MANIFEST.characters.pip.portrait,
      'pip'
    );
    primaryCta.textContent = 'THROW SNOWBALL!';
  }
}

// Event Wiring
primaryCta.addEventListener('click', (e) => {
  sound.unlock();
  const r = e.currentTarget.getBoundingClientRect();
  fx.spawnSparkles(r.left + r.width / 2, r.top, 14);

  if (state.scene === 'opening') {
    goToScene('name');
  } else if (state.scene === 'intro') {
    if (state.introStep === 0) {
      state.introStep = 1;
      renderIntroStep();
    } else {
      goToScene('game');
    }
  } else if (state.scene === 'finale') {
    goToScene('card');
  }
});

nameForm.addEventListener('submit', (e) => {
  e.preventDefault();
  sound.unlock();
  const raw = nameInput.value.trim();
  state.visitorName = raw || 'Friend';
  goToScene('intro');
});

btnToFinale.addEventListener('click', () => {
  sound.unlock();
  goToScene('finale');
});

btnSaveCard.addEventListener('click', () => {
  if (!state.cardDataUrl) return;
  const a = document.createElement('a');
  a.href = state.cardDataUrl;
  a.download = `happy-new-year-2027-${state.visitorName.toLowerCase().replace(/[^a-z0-9]+/g, '-')}.png`;
  a.click();
  shareStatus.textContent = 'Saved PNG card!';
});

btnShareCard.addEventListener('click', async () => {
  if (!state.cardBlob) return;
  const file = new File([state.cardBlob], 'happy-new-year-2027.png', { type: 'image/png' });
  if (navigator.canShare && navigator.canShare({ files: [file] })) {
    try {
      await navigator.share({
        title: 'Happy New Year 2027!',
        text: `${state.visitorName} scored ${state.score} pts in The Great 2027 Bash!`,
        files: [file],
      });
      shareStatus.textContent = 'Shared!';
      return;
    } catch {
      // User cancelled or share unsupported; fall back to download
    }
  }
  btnSaveCard.click();
  shareStatus.textContent = 'Native sharing unavailable here — downloaded your PNG card instead!';
});

btnPlayAgain.addEventListener('click', () => {
  sound.unlock();
  goToScene('game');
});

// Character click Easter egg in Opening/Intro
document.querySelectorAll('.char-slot').forEach((slot) => {
  slot.addEventListener('click', () => {
    if (state.scene !== 'opening') return;
    sound.unlock();
    const key = slot.dataset.char;
    const rect = slot.getBoundingClientRect();
    fx.spawnSparkles(rect.left + rect.width / 2, rect.top + rect.height * 0.35, 14);
    if (key === 'frosty') {
      setDialogue('Frosty', 'I HAVE A PLAN! I THINK!', ASSET_MANIFEST.characters.frosty.portrait, 'frosty');
    } else if (key === 'pip') {
      setDialogue('Pip', 'Rules are just suggestions!', ASSET_MANIFEST.characters.pip.portrait, 'pip');
    } else {
      setDialogue('Twinkle', 'More happiness! LESS BORING!', ASSET_MANIFEST.characters.twinkle.portrait, 'twinkle');
    }
  });
});

// Boot
goToScene('opening');
