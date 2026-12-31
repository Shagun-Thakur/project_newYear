import { ASSET_MANIFEST } from '../assets/manifest.js';

/**
 * Character Voice Manager
 * - Primary: Pre-generated neural character MP3 clips (expressive & child voices)
 * - Fallback: Browser-native Web Speech API if a clip is unavailable
 * - Cancels previous audio/speech before playing (never queues/overlaps)
 * - No autoplay prior to first user interaction
 */

const PROFILES = {
  frosty: { pitch: 1.38, rate: 1.08, volume: 1.0 },
  pip: { pitch: 1.56, rate: 1.24, volume: 1.0 },
  twinkle: { pitch: 1.78, rate: 1.12, volume: 1.0 },
  excited_child: { pitch: 1.92, rate: 1.16, volume: 1.0 },
};

export class TTSManager {
  constructor() {
    this.supported =
      typeof window !== 'undefined' &&
      'speechSynthesis' in window &&
      typeof window.SpeechSynthesisUtterance === 'function';
    this.enabled = true;
    this.unlocked = false;
    this.voices = [];
    this._currentAudio = null;

    if (this.supported) {
      this._loadVoices();
      if (typeof window.speechSynthesis.addEventListener === 'function') {
        window.speechSynthesis.addEventListener('voiceschanged', () => this._loadVoices());
      } else {
        window.speechSynthesis.onvoiceschanged = () => this._loadVoices();
      }
    }
  }

  _loadVoices() {
    if (!this.supported) return;
    try {
      const list = window.speechSynthesis.getVoices() || [];
      if (list.length > 0) this.voices = list;
    } catch {
      this.voices = [];
    }
  }

  unlock() {
    this.unlocked = true;
    this._loadVoices();
  }

  setEnabled(enabled) {
    this.enabled = Boolean(enabled);
    if (!this.enabled) {
      this.stop();
    }
  }

  stop() {
    if (this._currentAudio) {
      try {
        this._currentAudio.pause();
        this._currentAudio.currentTime = 0;
        this._currentAudio.onended = null;
        this._currentAudio.onerror = null;
      } catch {
        // Ignore audio cleanup errors
      }
      this._currentAudio = null;
    }
    if (this.supported) {
      try {
        window.speechSynthesis.cancel();
      } catch {
        // Ignore cancel errors
      }
    }
  }

  /**
   * Speak a character line, preferring the pre-generated neural MP3 clip (`clipKey`),
   * optionally speaking a dynamic visitor name before or after the clip.
   */
  speak(characterKey, text, onEnd, clipKey = null, nameParts = null) {
    if (!this.enabled || !this.unlocked) {
      if (typeof onEnd === 'function') onEnd(false);
      return;
    }

    this.stop();

    const clipUrl = clipKey && ASSET_MANIFEST.voices ? ASSET_MANIFEST.voices[clipKey] : null;
    if (clipUrl) {
      const playClip = () => {
        if (!this.enabled) {
          if (typeof onEnd === 'function') onEnd(false);
          return;
        }
        try {
          const audio = new Audio(clipUrl);
          audio.volume = 1.0;
          this._currentAudio = audio;
          let settled = false;
          const done = (ok) => {
            if (settled) return;
            settled = true;
            if (this._currentAudio === audio) this._currentAudio = null;
            if (ok && nameParts && nameParts.after) {
              this._speakFallback(characterKey, `${nameParts.after}!`, onEnd);
            } else if (typeof onEnd === 'function') {
              onEnd(ok);
            }
          };
          audio.onended = () => done(true);
          audio.onerror = () => {
            this._currentAudio = null;
            this._speakFallback(characterKey, text, onEnd);
          };
          const playPromise = audio.play();
          if (playPromise && typeof playPromise.catch === 'function') {
            playPromise.catch(() => {
              this._currentAudio = null;
              this._speakFallback(characterKey, text, onEnd);
            });
          }
        } catch {
          this._speakFallback(characterKey, text, onEnd);
        }
      };

      if (nameParts && nameParts.before && this.supported) {
        let advanced = false;
        const advance = () => {
          if (advanced) return;
          advanced = true;
          playClip();
        };
        const safety = setTimeout(advance, 1200);
        this._speakFallback(characterKey, `${nameParts.before}!`, () => {
          clearTimeout(safety);
          advance();
        });
      } else {
        playClip();
      }
      return;
    }

    this._speakFallback(characterKey, text, onEnd);
  }

  _speakFallback(characterKey, text, onEnd) {
    if (!this.supported) {
      if (typeof onEnd === 'function') onEnd(false);
      return;
    }
    const cleanText = String(text || '').trim();
    if (!cleanText) {
      if (typeof onEnd === 'function') onEnd(false);
      return;
    }

    try {
      const utterance = new window.SpeechSynthesisUtterance(cleanText);
      const profile = PROFILES[characterKey] || PROFILES.frosty;
      utterance.pitch = profile.pitch;
      utterance.rate = profile.rate;
      utterance.volume = profile.volume;
      utterance.lang = 'en-US';

      if (typeof onEnd === 'function') {
        utterance.onend = () => onEnd(true);
        utterance.onerror = () => onEnd(false);
      }

      window.speechSynthesis.speak(utterance);
    } catch {
      if (typeof onEnd === 'function') onEnd(false);
    }
  }
}
