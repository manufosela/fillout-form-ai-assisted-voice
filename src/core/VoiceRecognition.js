/**
 * @typedef {'idle' | 'listening' | 'error'} VoiceState
 */

/**
 * @typedef {Object} VoiceRecognitionOptions
 * @property {string} [lang] - Codigo de idioma (es-ES, en-US)
 * @property {boolean} [continuous] - Reconocimiento continuo
 * @property {boolean} [interimResults] - Mostrar resultados parciales
 */

/**
 * @typedef {Object} VoiceRecognitionCallbacks
 * @property {(transcript: string, isFinal: boolean) => void} [onResult]
 * @property {(error: {code: string, message: string}) => void} [onError]
 * @property {(transcript: string) => void} [onEnd]
 */

/**
 * Wrapper para la Web Speech API (SpeechRecognition)
 */
export class VoiceRecognition {
  /**
   * @param {VoiceRecognitionOptions} [options]
   */
  constructor(options = {}) {
    /** @type {string} */
    this.lang = options.lang || 'es-ES';
    /** @type {boolean} */
    this.continuous = options.continuous ?? false;
    /** @type {boolean} */
    this.interimResults = options.interimResults ?? true;
    /** @type {VoiceState} */
    this.state = 'idle';
    /** @type {string} */
    this._transcript = '';
    /** @type {SpeechRecognition|null} */
    this._recognition = null;
    /** @type {VoiceRecognitionCallbacks} */
    this._callbacks = {};
  }

  /**
   * Verifica si el navegador soporta SpeechRecognition
   * @returns {boolean}
   */
  static isSupported() {
    return !!(
      window.SpeechRecognition ||
      /** @type {any} */ (window).webkitSpeechRecognition
    );
  }

  /**
   * Configura los callbacks del reconocimiento
   * @param {VoiceRecognitionCallbacks} callbacks
   */
  setCallbacks(callbacks) {
    this._callbacks = callbacks;
  }

  /**
   * Inicia el reconocimiento de voz
   * @returns {boolean} true si se inicio correctamente
   */
  start() {
    if (!VoiceRecognition.isSupported()) {
      this._handleError('not-supported', 'SpeechRecognition no soportado en este navegador');
      return false;
    }

    if (this.state === 'listening') {
      return false;
    }

    this._transcript = '';
    this._createRecognition();
    try {
      this._recognition?.start();
      this.state = 'listening';
      return true;
    } catch (e) {
      this._handleError('start-failed', /** @type {Error} */ (e).message);
      return false;
    }
  }

  /**
   * Detiene el reconocimiento de voz (espera resultado final)
   */
  stop() {
    if (this._recognition && this.state === 'listening') {
      this._recognition.stop();
    }
  }

  /**
   * Aborta el reconocimiento de voz (descarta resultados)
   */
  abort() {
    if (this._recognition) {
      this._recognition.abort();
      this.state = 'idle';
      this._transcript = '';
    }
  }

  /**
   * Cambia el idioma del reconocimiento
   * @param {string} lang - Codigo de idioma (es-ES, en-US)
   */
  setLang(lang) {
    this.lang = lang;
    if (this._recognition) {
      this._recognition.lang = lang;
    }
  }

  /**
   * Obtiene la transcripcion acumulada
   * @returns {string}
   */
  getTranscript() {
    return this._transcript;
  }

  /**
   * Crea y configura la instancia de SpeechRecognition
   * @private
   */
  _createRecognition() {
    const SpeechRecognitionAPI =
      window.SpeechRecognition ||
      /** @type {any} */ (window).webkitSpeechRecognition;

    this._recognition = new SpeechRecognitionAPI();
    this._recognition.lang = this.lang;
    this._recognition.continuous = this.continuous;
    this._recognition.interimResults = this.interimResults;

    this._recognition.onresult = (event) => this._onResult(event);
    this._recognition.onerror = (event) => this._onError(event);
    this._recognition.onend = () => this._onEnd();
  }

  /**
   * Maneja resultados del reconocimiento
   * @param {SpeechRecognitionEvent} event
   * @private
   */
  _onResult(event) {
    let interimTranscript = '';
    let finalTranscript = '';

    for (let i = event.resultIndex; i < event.results.length; i++) {
      const result = event.results[i];
      if (result.isFinal) {
        finalTranscript += result[0].transcript;
      } else {
        interimTranscript += result[0].transcript;
      }
    }

    if (finalTranscript) {
      this._transcript += finalTranscript;
      this._callbacks.onResult?.(finalTranscript, true);
    } else if (interimTranscript) {
      this._callbacks.onResult?.(interimTranscript, false);
    }
  }

  /**
   * Maneja errores del reconocimiento
   * @param {SpeechRecognitionErrorEvent} event
   * @private
   */
  _onError(event) {
    const errorMessages = {
      'no-speech': 'No se detecto voz',
      'audio-capture': 'No se pudo capturar audio. Verifica el microfono',
      'not-allowed': 'Permiso de microfono denegado',
      'network': 'Error de red durante el reconocimiento',
      'aborted': 'Reconocimiento abortado',
      'language-not-supported': 'Idioma no soportado',
    };

    const message = errorMessages[event.error] || `Error: ${event.error}`;
    this._handleError(event.error, message);
  }

  /**
   * Maneja el fin del reconocimiento
   * @private
   */
  _onEnd() {
    this.state = 'idle';
    this._callbacks.onEnd?.(this._transcript);
  }

  /**
   * Despacha un error
   * @param {string} code
   * @param {string} message
   * @private
   */
  _handleError(code, message) {
    this.state = 'error';
    this._callbacks.onError?.({ code, message });
  }

  /**
   * Libera recursos
   */
  destroy() {
    this.abort();
    this._recognition = null;
    this._callbacks = {};
  }
}
