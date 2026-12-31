import { ASSET_MANIFEST, preloadImages } from './assets/manifest.js';
import { createSnowfall } from './vfx/snowfall.js';
import { ParticleFX } from './vfx/effects.js';
import { SoundManager } from './audio/soundManager.js';
import { TTSManager } from './audio/ttsManager.js';
import { SnowballGame } from './game/snowballGame.js';
import { renderGreetingCard } from './card/greetingCard.js';

/**
 * Visitor Journey State Machine:
 * opening -> name -> intro -> game -> celebration -> card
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
  celebrationTimers: [],
};

// Elements
const backdrop = document.getElementById('scene-backdrop');
const arenaCanvas = document.getElementById('arena-canvas');
const titleBlock = document.getElementById('title-block');
const charsLayer = document.getElementById('characters-layer');
const pipEl = document.getElementById('char-pip');
const frostyEl = document.getElementById('char-frosty');
const twinkleEl = document.getElementById('char-twinkle');
const gameOverBanner = document.getElementById('game-over-banner');
const surpriseStatusText = document.getElementById('surprise-status-text');
const surpriseCountdown = document.getElementById('surprise-countdown');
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
const btnSfx = document.getElementById('btn-sfx');
const iconTts = document.getElementById('icon-tts');
const iconSfx = document.getElementById('icon-sfx');

// Bind initial assets & icons
backdrop.src = ASSET_MANIFEST.environments['ENV-OPN-01'];
pipEl.src = ASSET_MANIFEST.characters.pip.idle;
frostyEl.src = ASSET_MANIFEST.characters.frosty.idle;
twinkleEl.src = ASSET_MANIFEST.characters.twinkle.idle;

iconTts.src = ASSET_MANIFEST.icons.speechOn;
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
    goToScene('celebration');
  },
});
snowballGame.loadSprites();

// Audio & TTS toggles (no autoplay)
btnTts.addEventListener('click', () => {
  tts.unlock();
  const next = !tts.enabled;
  tts.setEnabled(next);
  iconTts.src = next ? ASSET_MANIFEST.icons.speechOn : ASSET_MANIFEST.icons.speechOff;
  btnTts.classList.toggle('is-muted', !next);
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

function setDialogue(speaker, text, portrait, activeCharKey, clipKey = null, nameParts = null) {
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
    tts.speak(activeCharKey, text, null, clipKey, nameParts);
  }
}

function runCelebrationShow() {
  const w = window.innerWidth;
  const h = window.innerHeight;

  const loadingLines = {
    5: 'Loading the surprise... sweeping up snowballs...',
    4: "Loading the surprise... hiding Pip's snowball stash...",
    3: 'Loading the surprise... untangling 2027 fairy lights...',
    2: 'Loading the surprise... convincing Frosty not to melt...',
    1: 'HOLD YOUR HATS...',
    0: 'HOLD YOUR HATS...',
  };

  let secondsLeft = 5;
  surpriseCountdown.textContent = secondsLeft;
  surpriseStatusText.textContent = loadingLines[5];
  gameOverBanner.hidden = false;
  sound.playGameOver();

  const tickInterval = setInterval(() => {
    secondsLeft = Math.max(0, secondsLeft - 1);
    surpriseCountdown.textContent = secondsLeft;
    surpriseStatusText.textContent = loadingLines[secondsLeft] || loadingLines[1];
  }, 1000);
  state.celebrationTimers.push(tickInterval);

  // 5-second anticipatory pause before the grand explosion & TTS
  const pauseTimer = setTimeout(() => {
    clearInterval(tickInterval);
    if (state.scene !== 'celebration') return;

    gameOverBanner.hidden = true;
    celebrationBanner.hidden = false;
    bottomDock.hidden = false;
    primaryCta.hidden = false;
    primaryCta.textContent = 'OPEN YOUR 2027 GIFT';

    // Huge confetti explosion + fireworks + grand sound
    fx.spawnConfetti(w * 0.2, h * 0.35, 65);
    fx.spawnConfetti(w * 0.5, h * 0.25, 80);
    fx.spawnConfetti(w * 0.8, h * 0.35, 65);
    fx.spawnFirework(w * 0.22, h * 0.22, 46);
    fx.spawnFirework(w * 0.78, h * 0.22, 46);
    sound.playGrandCelebration();

    const t1 = setTimeout(() => {
      fx.spawnFirework(w * 0.5, h * 0.16, 52);
      fx.spawnConfetti(w * 0.35, h * 0.3, 45);
      fx.spawnConfetti(w * 0.65, h * 0.3, 45);
    }, 700);
    state.celebrationTimers.push(t1);

    // Excited, enthusiastic, childish TTS reading everything that's written
    let transitioned = false;
    const finishToCard = () => {
      if (transitioned || state.scene !== 'celebration') return;
      transitioned = true;
      const tDone = setTimeout(() => {
        if (state.scene === 'celebration') goToScene('card');
      }, 900);
      state.celebrationTimers.push(tDone);
    };

    tts.speak(
      'excited_child',
      'HAPPY NEW YEAR 2027! Have a great year ahead',
      (spoke) => {
        if (spoke) {
          finishToCard();
        } else {
          // Fallback if TTS is muted or unsupported
          const tFallback = setTimeout(finishToCard, 3500);
          state.celebrationTimers.push(tFallback);
        }
      },
      'celebration_2027'
    );
  }, 5000);

  state.celebrationTimers.push(pauseTimer);
}

function goToScene(next) {
  state.scene = next;
  snowballGame.stop();
  clearCelebrationTimers();
  tts.stop();

  // Reset visibility
  titleBlock.hidden = true;
  charsLayer.hidden = true;
  arenaCanvas.hidden = true;
  gameOverBanner.hidden = true;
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
  } else if (next === 'celebration') {
    backdrop.src = ASSET_MANIFEST.environments['ENV-OPN-01'];
    // All three characters celebrate together after the 5-second pause!
    frostyEl.src = ASSET_MANIFEST.characters.frosty.talking;
    pipEl.src = ASSET_MANIFEST.characters.pip.taunting;
    twinkleEl.src = ASSET_MANIFEST.characters.twinkle.celebrating;

    charsLayer.hidden = false;
    runCelebrationShow();
  } else if (next === 'card') {
    backdrop.src = ASSET_MANIFEST.environments['ENV-OPN-01'];
    cardView.hidden = false;
    shareStatus.textContent = 'Preparing your 1200×800 keepsake card...';
    renderGreetingCard({
      name: state.visitorName,
      hits: state.hits,
      misses: state.misses,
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

const WEIRD_RESOLUTIONS = [
  'eat snacks without guilt and never fold laundry on Sundays!',
  'drink water, stay weird, and ignore emails after 6 PM!',
  'dance like a penguin whenever nobody is looking!',
  'always take the extra dessert—it is 2027 law!',
];

function renderIntroStep() {
  if (state.introStep === 0) {
    const isBoss = /^shagun$/i.test(state.visitorName.trim());
    const line = isBoss
      ? `WAIT—THE BOSS IS HERE?! ACT NORMAL! It's time for a little New Year game, ${state.visitorName}!`
      : `STOP EVERYTHING! It's time for a little New Year game, ${state.visitorName}!`;
    setDialogue(
      'Frosty — Event Manager',
      line,
      ASSET_MANIFEST.characters.frosty.portrait,
      'frosty',
      isBoss ? 'frosty_boss' : 'frosty_intro',
      { after: state.visitorName }
    );
    primaryCta.textContent = 'CONTINUE';
  } else if (state.introStep === 1) {
    const idx = Math.floor(Math.random() * WEIRD_RESOLUTIONS.length);
    const res = WEIRD_RESOLUTIONS[idx];
    setDialogue(
      'Twinkle — Celebration Specialist',
      `By Frostville law, your official 2027 resolution is to ${res}`,
      ASSET_MANIFEST.characters.twinkle.portrait,
      'twinkle',
      `twinkle_res_${idx}`
    );
    primaryCta.textContent = 'I PROMISE!';
  } else {
    setDialogue(
      'Pip — Snowball Champion',
      `${state.visitorName}! If you want to know what's inside, hit as many targets as you can in 25 seconds!`,
      ASSET_MANIFEST.characters.pip.portrait,
      'pip',
      'pip_challenge',
      { before: state.visitorName }
    );
    primaryCta.textContent = 'THROW SNOWBALL!';
  }
}

// Event Wiring
primaryCta.addEventListener('click', (e) => {
  sound.unlock();
  tts.unlock();
  const r = e.currentTarget.getBoundingClientRect();
  fx.spawnSparkles(r.left + r.width / 2, r.top, 14);

  if (state.scene === 'opening') {
    goToScene('name');
  } else if (state.scene === 'intro') {
    if (state.introStep < 2) {
      state.introStep += 1;
      renderIntroStep();
    } else {
      goToScene('game');
    }
  } else if (state.scene === 'celebration') {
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
        text: `A little New Year wish for ${state.visitorName} from Shagun!`,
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
  tts.unlock();
  tts.stop();
  goToScene('game');
});

// Character click Easter egg in Opening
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

// Boot
goToScene('opening');
