/**
 * Browser-Native Web Speech API TTS Manager
 * - Distinct voice profiles for Frosty, Pip, and Twinkle
 * - Robust voice loading with `voiceschanged`
 * - Cancels previous utterances before speaking (never queues/overlaps)
 * - No autoplay prior to first user interaction
 * - Graceful no-op on unsupported browsers
 */

const PROFILES = {
  frosty: { pitch: 1.18, rate: 1.04, volume: 0.95 },
  pip: { pitch: 1.08, rate: 1.18, volume: 0.95 },
  twinkle: { pitch: 1.32, rate: 1.08, volume: 0.95 },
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
      if (list.length > 0) {
        this.voices = list;
      }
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
    if (!this.supported) return;
    try {
      window.speechSynthesis.cancel();
    } catch {
      // Ignore browser-specific cancel quirks
    }
  }

  _pickVoice(characterKey) {
    if (!this.voices || this.voices.length === 0) return null;
    const enVoices = this.voices.filter((v) => /^en/i.test(v.lang || ''));
    const pool = enVoices.length > 0 ? enVoices : this.voices;

    // Try to assign distinct voices across the 3 characters when multiple English voices exist
    const idxMap = { frosty: 0, pip: 1, twinkle: 2 };
    const idx = (idxMap[characterKey] ?? 0) % pool.length;
    return pool[idx] || pool[0];
  }

  speak(characterKey, text) {
    if (!this.supported || !this.enabled || !this.unlocked) return;
    const cleanText = String(text || '').trim();
    if (!cleanText) return;

    this.stop();

    try {
      const utterance = new window.SpeechSynthesisUtterance(cleanText);
      const profile = PROFILES[characterKey] || PROFILES.frosty;
      utterance.pitch = profile.pitch;
      utterance.rate = profile.rate;
      utterance.volume = profile.volume;

      const voice = this._pickVoice(characterKey);
      if (voice) {
        utterance.voice = voice;
        utterance.lang = voice.lang;
      } else {
        utterance.lang = 'en-US';
      }

      window.speechSynthesis.speak(utterance);
    } catch {
      // Fail silently; written dialogue remains visible
    }
  }
}
