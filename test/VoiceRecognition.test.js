import { expect } from '@open-wc/testing';
import { VoiceRecognition } from '../src/core/VoiceRecognition.js';

/**
 * Mock de SpeechRecognition para tests
 */
class MockSpeechRecognition {
  constructor() {
    this.lang = '';
    this.continuous = false;
    this.interimResults = false;
    this.onresult = null;
    this.onerror = null;
    this.onend = null;
    this._started = false;
  }

  start() {
    this._started = true;
  }

  stop() {
    this._started = false;
    if (this.onend) {
      this.onend();
    }
  }

  abort() {
    this._started = false;
  }

  /** Simula un resultado de reconocimiento */
  _simulateResult(transcript, isFinal = true) {
    if (this.onresult) {
      const event = {
        resultIndex: 0,
        results: [{
          0: { transcript },
          isFinal,
          length: 1,
        }],
      };
      event.results.length = 1;
      this.onresult(event);
    }
  }

  /** Simula un error */
  _simulateError(error) {
    if (this.onerror) {
      this.onerror({ error });
    }
  }
}

describe('VoiceRecognition', () => {
  let originalSpeechRecognition;

  beforeEach(() => {
    originalSpeechRecognition = window.SpeechRecognition;
    window.SpeechRecognition = /** @type {any} */ (MockSpeechRecognition);
  });

  afterEach(() => {
    window.SpeechRecognition = originalSpeechRecognition;
  });

  describe('isSupported', () => {
    it('should return true when SpeechRecognition is available', () => {
      expect(VoiceRecognition.isSupported()).to.be.true;
    });

    it('should return true when webkitSpeechRecognition is available', () => {
      window.SpeechRecognition = undefined;
      /** @type {any} */ (window).webkitSpeechRecognition = MockSpeechRecognition;

      expect(VoiceRecognition.isSupported()).to.be.true;

      delete /** @type {any} */ (window).webkitSpeechRecognition;
    });

    it('should return false when no SpeechRecognition is available', () => {
      window.SpeechRecognition = undefined;

      expect(VoiceRecognition.isSupported()).to.be.false;
    });
  });

  describe('constructor', () => {
    it('should set default options', () => {
      const vr = new VoiceRecognition();

      expect(vr.lang).to.equal('es-ES');
      expect(vr.continuous).to.be.false;
      expect(vr.interimResults).to.be.true;
      expect(vr.state).to.equal('idle');
    });

    it('should accept custom options', () => {
      const vr = new VoiceRecognition({
        lang: 'en-US',
        continuous: true,
        interimResults: false,
      });

      expect(vr.lang).to.equal('en-US');
      expect(vr.continuous).to.be.true;
      expect(vr.interimResults).to.be.false;
    });
  });

  describe('start', () => {
    it('should start recognition and change state to listening', () => {
      const vr = new VoiceRecognition();

      const result = vr.start();

      expect(result).to.be.true;
      expect(vr.state).to.equal('listening');
    });

    it('should return false if already listening', () => {
      const vr = new VoiceRecognition();
      vr.start();

      const result = vr.start();

      expect(result).to.be.false;
    });

    it('should return false and set error if not supported', () => {
      window.SpeechRecognition = undefined;
      const vr = new VoiceRecognition();
      let errorReceived = null;
      vr.setCallbacks({
        onError: (err) => { errorReceived = err; },
      });

      const result = vr.start();

      expect(result).to.be.false;
      expect(vr.state).to.equal('error');
      expect(errorReceived.code).to.equal('not-supported');
    });

    it('should configure recognition with correct lang', () => {
      const vr = new VoiceRecognition({ lang: 'en-US' });
      vr.start();

      expect(vr._recognition.lang).to.equal('en-US');
    });
  });

  describe('stop', () => {
    it('should stop recognition and trigger onEnd', () => {
      const vr = new VoiceRecognition();
      let endTranscript = null;
      vr.setCallbacks({
        onEnd: (transcript) => { endTranscript = transcript; },
      });
      vr.start();

      vr.stop();

      expect(vr.state).to.equal('idle');
      expect(endTranscript).to.equal('');
    });
  });

  describe('abort', () => {
    it('should abort recognition and reset state', () => {
      const vr = new VoiceRecognition();
      vr.start();

      vr.abort();

      expect(vr.state).to.equal('idle');
      expect(vr.getTranscript()).to.equal('');
    });
  });

  describe('callbacks', () => {
    it('should call onResult with final transcript', () => {
      const vr = new VoiceRecognition();
      let resultText = '';
      let resultFinal = false;
      vr.setCallbacks({
        onResult: (text, isFinal) => {
          resultText = text;
          resultFinal = isFinal;
        },
      });
      vr.start();

      vr._recognition._simulateResult('hola mundo', true);

      expect(resultText).to.equal('hola mundo');
      expect(resultFinal).to.be.true;
      expect(vr.getTranscript()).to.equal('hola mundo');
    });

    it('should call onResult with interim transcript', () => {
      const vr = new VoiceRecognition();
      let resultText = '';
      let resultFinal = true;
      vr.setCallbacks({
        onResult: (text, isFinal) => {
          resultText = text;
          resultFinal = isFinal;
        },
      });
      vr.start();

      vr._recognition._simulateResult('hola', false);

      expect(resultText).to.equal('hola');
      expect(resultFinal).to.be.false;
      expect(vr.getTranscript()).to.equal('');
    });

    it('should accumulate final transcripts', () => {
      const vr = new VoiceRecognition();
      vr.setCallbacks({});
      vr.start();

      vr._recognition._simulateResult('hola ', true);
      vr._recognition._simulateResult('mundo', true);

      expect(vr.getTranscript()).to.equal('hola mundo');
    });

    it('should call onError with error info', () => {
      const vr = new VoiceRecognition();
      let errorReceived = null;
      vr.setCallbacks({
        onError: (err) => { errorReceived = err; },
      });
      vr.start();

      vr._recognition._simulateError('not-allowed');

      expect(errorReceived).to.not.be.null;
      expect(errorReceived.code).to.equal('not-allowed');
      expect(errorReceived.message).to.include('Permiso');
      expect(vr.state).to.equal('error');
    });

    it('should call onEnd with accumulated transcript', () => {
      const vr = new VoiceRecognition();
      let endTranscript = null;
      vr.setCallbacks({
        onEnd: (transcript) => { endTranscript = transcript; },
      });
      vr.start();
      vr._recognition._simulateResult('mi texto', true);

      vr.stop();

      expect(endTranscript).to.equal('mi texto');
    });
  });

  describe('setLang', () => {
    it('should update the lang property', () => {
      const vr = new VoiceRecognition({ lang: 'es-ES' });
      vr.start();

      vr.setLang('en-US');

      expect(vr.lang).to.equal('en-US');
      expect(vr._recognition.lang).to.equal('en-US');
    });
  });

  describe('destroy', () => {
    it('should abort and clean up', () => {
      const vr = new VoiceRecognition();
      vr.start();

      vr.destroy();

      expect(vr._recognition).to.be.null;
      expect(vr.state).to.equal('idle');
    });
  });
});
