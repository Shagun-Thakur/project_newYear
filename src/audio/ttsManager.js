/**
 * Browser-Native Web Speech API TTS Manager
 * - Animated, cartoonish voice profiles for Frosty, Pip, and Twinkle
 * - Prefers expressive/natural English system voices when available
 * - Robust voice loading with `voiceschanged`
 * - Cancels previous utterances before speaking (never queues/overlaps)
 * - No autoplay prior to first user interaction
 * - Graceful no-op on unsupported browsers
 */

const PROFILES = {
  // Energetic, friendly, animated snowman
  frosty: { pitch: 1.38, rate: 1.08, volume: 1.0 },
  // Cheeky, fast-talking, bouncy little penguin
  pip: { pitch: 1.56, rate: 1.24, volume: 1.0 },
  // Sparkly, bright, bubbly star mascot
  twinkle: { pitch: 1.78, rate: 1.12, volume: 1.0 },
  // Most excited, enthusiastic, childish celebration voice
  excited_child: { pitch: 1.92, rate: 1.16, volume: 1.0 },
};

const PREFERRED_VOICE_PATTERNS = [
  /google us english/i,
  /google uk english female/i,
  /aria|jenny|ana|zira|samantha|karen|tessa/i,
  /natural|online/i,
];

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

    // Rank expressive voices first
    const ranked = [...pool].sort((a, b) => {
      const score = (v) => {
        const name = v.name || '';
        for (let i = 0; i < PREFERRED_VOICE_PATTERNS.length; i++) {
          if (PREFERRED_VOICE_PATTERNS[i].test(name)) return PREFERRED_VOICE_PATTERNS.length - i;
        }
        return 0;
      };
      return score(b) - score(a);
    });

    const idxMap = { frosty: 0, pip: 1, twinkle: 2, excited_child: 2 };
    const idx = (idxMap[characterKey] ?? 0) % ranked.length;
    return ranked[idx] || ranked[0];
  }

  speak(characterKey, text, onEnd) {
    if (!this.supported || !this.enabled || !this.unlocked) {
      if (typeof onEnd === 'function') onEnd(false);
      return;
    }
    const cleanText = String(text || '').trim();
    if (!cleanText) {
      if (typeof onEnd === 'function') onEnd(false);
      return;
    }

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

      if (typeof onEnd === 'function') {
        utterance.onend = () => onEnd(true);
        utterance.onerror = () => onEnd(false);
      }

      window.speechSynthesis.speak(utterance);
    } catch {
      // Fail silently; written dialogue remains visible
      if (typeof onEnd === 'function') onEnd(false);
    }
  }
}
