/**
 * Asset Bible Manifest & Preloader (Section 12 & 16)
 * Maps Asset Bible IDs to local assets using import.meta.url so paths work
 * identically in Vite dev/build and native ES-module static serving.
 */

const url = (rel) => new URL(`../../assets/${rel}`, import.meta.url).href;

export const ASSET_MANIFEST = {
  environments: {
    'ENV-OPN-01': url('backgrounds/frostville_opening.webp'),
    'ENV-ARN-01': url('backgrounds/frostville_arena.webp'),
  },
  characters: {
    frosty: {
      idle: url('characters/frosty/frosty_idle.webp'),
      talking: url('characters/frosty/frosty_talking.webp'),
      portrait: url('characters/frosty/frosty_portrait.webp'),
    },
    pip: {
      idle: url('characters/pip/pip_idle.webp'),
      taunting: url('characters/pip/pip_taunting.webp'),
      portrait: url('characters/pip/pip_portrait.webp'),
    },
    twinkle: {
      idle: url('characters/twinkle/twinkle_idle.webp'),
      celebrating: url('characters/twinkle/twinkle_celebrating.webp'),
      portrait: url('characters/twinkle/twinkle_portrait.webp'),
    },
  },
  props: {
    'PRP-GFT-01': url('props/gift_target.webp'),
    'PRP-STR-01': url('props/golden_star.webp'),
  },
  icons: {
    soundOn: url('ui/icons/sound_on.svg'),
    soundOff: url('ui/icons/sound_off.svg'),
    speechOn: url('ui/icons/speech_on.svg'),
    speechOff: url('ui/icons/speech_off.svg'),
    musicOn: url('ui/icons/music_on.svg'),
    timer: url('ui/icons/timer.svg'),
    trophy: url('ui/icons/trophy.svg'),
    download: url('ui/icons/download.svg'),
    share: url('ui/icons/share.svg'),
    sparkle: url('ui/icons/sparkle.svg'),
  },
  voices: {
    frosty_plan: url('audio/voices/frosty_plan.mp3'),
    frosty_intro: url('audio/voices/frosty_intro.mp3'),
    frosty_boss: url('audio/voices/frosty_boss.mp3'),
    pip_rules: url('audio/voices/pip_rules.mp3'),
    pip_challenge: url('audio/voices/pip_challenge.mp3'),
    pip_panic: url('audio/voices/pip_panic.mp3'),
    twinkle_happy: url('audio/voices/twinkle_happy.mp3'),
    twinkle_res_0: url('audio/voices/twinkle_res_0.mp3'),
    twinkle_res_1: url('audio/voices/twinkle_res_1.mp3'),
    twinkle_res_2: url('audio/voices/twinkle_res_2.mp3'),
    twinkle_res_3: url('audio/voices/twinkle_res_3.mp3'),
    celebration_2027: url('audio/voices/celebration_2027.mp3'),
  },
  pendingQuota: [
    'PRP-SNW-01 (snowball)',
    'TGT-DP-01 (target_dancing_penguin)',
    'TGT-FS-01 (target_friendly_snowman)',
  ],
};

/**
 * Preload a list of image URLs and return loaded Image objects keyed by URL.
 */
export function preloadImages(urls) {
  return Promise.all(
    urls.map(
      (src) =>
        new Promise((resolve) => {
          const img = new Image();
          img.onload = () => resolve({ src, img, ok: true });
          img.onerror = () => resolve({ src, img: null, ok: false });
          img.src = src;
        })
    )
  );
}
