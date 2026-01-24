import { expect } from '@open-wc/testing';
import { VoiceSynthesis } from '../src/core/VoiceSynthesis.js';

/**
 * Mock de SpeechSynthesisUtterance
 */
class MockUtterance {
  constructor(text) {
    this.text = text;
    this.lang = '';
    this.rate = 1;
    this.pitch = 1;
    this.volume = 1;
    this.voice = null;
    this.onend = null;
    this.onerror = null;
  }
}

describe('VoiceSynthesis', () => {
  let originalSpeechSynthesis;
  let originalUtterance;
  let lastUtterance;
  let mockSynthesis;

  beforeEach(() => {
    originalSpeechSynthesis = window.speechSynthesis;
    originalUtterance = window.SpeechSynthesisUtterance;
    lastUtterance = null;

    mockSynthesis = {
      speaking: false,
      _utterances: [],
      speak(utterance) {
        lastUtterance = utterance;
        this._utterances.push(utterance);
        this.speaking = true;
        // Simular que termina inmediatamente
        setTimeout(() => {
          this.speaking = false;
          if (utterance.onend) {
            utterance.onend();
          }
        }, 0);
      },
      cancel() {
        this.speaking = false;
        this._utterances = [];
      },
      getVoices() {
        return [
          { lang: 'es-ES', name: 'Spanish Voice' },
          { lang: 'es-MX', name: 'Mexican Voice' },
          { lang: 'en-US', name: 'English Voice' },
          { lang: 'en-GB', name: 'British Voice' },
        ];
      },
    };

    Object.defineProperty(window, 'speechSynthesis', {
      value: mockSynthesis,
      writable: true,
      configurable: true,
    });

    window.SpeechSynthesisUtterance = /** @type {any} */ (MockUtterance);
  });

  afterEach(() => {
    Object.defineProperty(window, 'speechSynthesis', {
      value: originalSpeechSynthesis,
      writable: true,
      configurable: true,
    });
    window.SpeechSynthesisUtterance = originalUtterance;
  });

  describe('isSupported', () => {
    it('should return true when speechSynthesis is available', () => {
      expect(VoiceSynthesis.isSupported()).to.be.true;
    });
  });

  describe('constructor', () => {
    it('should set default options', () => {
      const vs = new VoiceSynthesis();

      expect(vs.lang).to.equal('es-ES');
      expect(vs.rate).to.equal(1);
      expect(vs.pitch).to.equal(1);
      expect(vs.volume).to.equal(1);
    });

    it('should accept custom options', () => {
      const vs = new VoiceSynthesis({
        lang: 'en-US',
        rate: 1.5,
        pitch: 0.8,
        volume: 0.5,
      });

      expect(vs.lang).to.equal('en-US');
      expect(vs.rate).to.equal(1.5);
      expect(vs.pitch).to.equal(0.8);
      expect(vs.volume).to.equal(0.5);
    });
  });

  describe('speak', () => {
    it('should create utterance with correct text and lang', async () => {
      const vs = new VoiceSynthesis({ lang: 'es-ES' });

      await vs.speak('Hola mundo');

      expect(lastUtterance).to.not.be.null;
      expect(lastUtterance.text).to.equal('Hola mundo');
      expect(lastUtterance.lang).to.equal('es-ES');
    });

    it('should apply rate, pitch and volume', async () => {
      const vs = new VoiceSynthesis({ rate: 1.5, pitch: 0.8, volume: 0.7 });

      await vs.speak('Test');

      expect(lastUtterance.rate).to.equal(1.5);
      expect(lastUtterance.pitch).to.equal(0.8);
      expect(lastUtterance.volume).to.equal(0.7);
    });

    it('should allow lang override per call', async () => {
      const vs = new VoiceSynthesis({ lang: 'es-ES' });

      await vs.speak('Hello', { lang: 'en-US' });

      expect(lastUtterance.lang).to.equal('en-US');
    });

    it('should resolve immediately for empty text', async () => {
      const vs = new VoiceSynthesis();

      await vs.speak('');
      await vs.speak('   ');

      expect(lastUtterance).to.be.null;
    });

    it('should reject on error', async () => {
      const vs = new VoiceSynthesis();

      mockSynthesis.speak = (utterance) => {
        lastUtterance = utterance;
        setTimeout(() => {
          if (utterance.onerror) {
            utterance.onerror({ error: 'synthesis-failed' });
          }
        }, 0);
      };

      try {
        await vs.speak('Error test');
        expect.fail('Should have thrown');
      } catch (e) {
        expect(e.message).to.include('TTS error');
      }
    });

    it('should resolve on canceled error (not reject)', async () => {
      const vs = new VoiceSynthesis();

      mockSynthesis.speak = (utterance) => {
        lastUtterance = utterance;
        setTimeout(() => {
          if (utterance.onerror) {
            utterance.onerror({ error: 'canceled' });
          }
        }, 0);
      };

      await vs.speak('Canceled test');
    });
  });

  describe('cancel', () => {
    it('should cancel speaking', () => {
      const vs = new VoiceSynthesis();
      mockSynthesis.speaking = true;

      vs.cancel();

      expect(mockSynthesis.speaking).to.be.false;
    });
  });

  describe('isSpeaking', () => {
    it('should return synthesis speaking state', () => {
      const vs = new VoiceSynthesis();

      expect(vs.isSpeaking()).to.be.false;

      mockSynthesis.speaking = true;

      expect(vs.isSpeaking()).to.be.true;
    });
  });

  describe('setLang', () => {
    it('should update the lang and reset cached voice', () => {
      const vs = new VoiceSynthesis({ lang: 'es-ES' });
      vs._voice = { lang: 'es-ES' };

      vs.setLang('en-US');

      expect(vs.lang).to.equal('en-US');
      expect(vs._voice).to.be.null;
    });
  });

  describe('getVoices', () => {
    it('should return voices for the configured lang', () => {
      const vs = new VoiceSynthesis({ lang: 'es-ES' });

      const voices = vs.getVoices();

      expect(voices).to.have.length(2);
      expect(voices[0].lang).to.equal('es-ES');
      expect(voices[1].lang).to.equal('es-MX');
    });

    it('should accept lang parameter override', () => {
      const vs = new VoiceSynthesis({ lang: 'es-ES' });

      const voices = vs.getVoices('en-US');

      expect(voices).to.have.length(2);
      expect(voices[0].lang).to.equal('en-US');
    });
  });

  describe('destroy', () => {
    it('should cancel any speaking', () => {
      const vs = new VoiceSynthesis();
      mockSynthesis.speaking = true;

      vs.destroy();

      expect(mockSynthesis.speaking).to.be.false;
    });
  });
});
