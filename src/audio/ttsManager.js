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
    this._player = typeof Audio !== 'undefined' ? new Audio() : null;
    this._activeDone = null;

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
    // Unlock persistent Audio element on iOS/Android inside user gesture
    if (this._player && !this._player.src) {
      try {
        this._player.src = 'data:audio/wav;base64,UklGRigAAABXQVZFZm10IBIAAAABAAEARKwAAIhYAQACABAAAABkYXRhAgAAAAEA';
        const p = this._player.play();
        if (p && typeof p.catch === 'function') p.catch(() => {});
      } catch {
        // Ignore
      }
    }
  }

  setEnabled(enabled) {
    this.enabled = Boolean(enabled);
    if (!this.enabled) {
      this.stop();
    }
  }

  stop() {
    if (this._player) {
      try {
        this._player.pause();
        this._player.currentTime = 0;
        this._player.onended = null;
        this._player.onerror = null;
      } catch {
        // Ignore audio cleanup errors
      }
    }
    this._activeDone = null;
    if (this.supported) {
      try {
        window.speechSynthesis.cancel();
      } catch {
        // Ignore cancel errors
      }
    }
  }

  /**
   * Speak a character line, preferring the pre-generated neural MP3 clip (`clipKey`).
   */
  speak(characterKey, text, onEnd, clipKey = null) {
    if (!this.enabled || !this.unlocked) {
      if (typeof onEnd === 'function') onEnd(false);
      return;
    }

    this.stop();

    const clipUrl = clipKey && ASSET_MANIFEST.voices ? ASSET_MANIFEST.voices[clipKey] : null;
    if (clipUrl && this._player) {
      try {
        const audio = this._player;
        audio.volume = 1.0;
        let settled = false;
        const done = (ok) => {
          if (settled) return;
          settled = true;
          if (typeof onEnd === 'function') onEnd(ok);
        };
        this._activeDone = done;
        audio.onended = () => done(true);
        audio.onerror = () => {
          if (!settled) {
            settled = true;
            this._speakFallback(characterKey, text, onEnd);
          }
        };
        audio.src = clipUrl;
        const playPromise = audio.play();
        if (playPromise && typeof playPromise.catch === 'function') {
          playPromise.catch(() => {
            if (!settled) {
              settled = true;
              this._speakFallback(characterKey, text, onEnd);
            }
          });
        }
        return;
      } catch {
        // Fall back to Web Speech API
      }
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
