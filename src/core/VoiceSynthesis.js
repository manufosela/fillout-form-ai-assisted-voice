/**
 * @typedef {Object} VoiceSynthesisOptions
 * @property {string} [lang] - Codigo de idioma (es-ES, en-US)
 * @property {number} [rate] - Velocidad de habla (0.1 - 10, default 1)
 * @property {number} [pitch] - Tono (0 - 2, default 1)
 * @property {number} [volume] - Volumen (0 - 1, default 1)
 */

/**
 * Wrapper para la Web SpeechSynthesis API (TTS)
 */
export class VoiceSynthesis {
  /**
   * @param {VoiceSynthesisOptions} [options]
   */
  constructor(options = {}) {
    /** @type {string} */
    this.lang = options.lang || 'es-ES';
    /** @type {number} */
    this.rate = options.rate ?? 1;
    /** @type {number} */
    this.pitch = options.pitch ?? 1;
    /** @type {number} */
    this.volume = options.volume ?? 1;
    /** @type {boolean} */
    this._speaking = false;
    /** @type {SpeechSynthesisVoice|null} */
    this._voice = null;
  }

  /**
   * Verifica si el navegador soporta SpeechSynthesis
   * @returns {boolean}
   */
  static isSupported() {
    return 'speechSynthesis' in window;
  }

  /**
   * Habla el texto proporcionado
   * @param {string} text - Texto a sintetizar
   * @param {Object} [options]
   * @param {string} [options.lang] - Override del idioma para esta frase
   * @returns {Promise<void>} Resuelve cuando termina de hablar
   */
  speak(text, options = {}) {
    return new Promise((resolve, reject) => {
      if (!VoiceSynthesis.isSupported()) {
        reject(new Error('SpeechSynthesis no soportado'));
        return;
      }

      if (!text || !text.trim()) {
        resolve();
        return;
      }

      this.cancel();

      const utterance = new SpeechSynthesisUtterance(text);
      utterance.lang = options.lang || this.lang;
      utterance.rate = this.rate;
      utterance.pitch = this.pitch;
      utterance.volume = this.volume;

      const voice = this._getVoice(utterance.lang);
      if (voice) {
        utterance.voice = voice;
      }

      utterance.onend = () => {
        this._speaking = false;
        resolve();
      };

      utterance.onerror = (event) => {
        this._speaking = false;
        if (event.error === 'canceled' || event.error === 'interrupted') {
          resolve();
        } else {
          reject(new Error(`TTS error: ${event.error}`));
        }
      };

      this._speaking = true;
      window.speechSynthesis.speak(utterance);
    });
  }

  /**
   * Cancela cualquier habla en curso
   */
  cancel() {
    if (VoiceSynthesis.isSupported()) {
      window.speechSynthesis.cancel();
      this._speaking = false;
    }
  }

  /**
   * Verifica si esta hablando actualmente
   * @returns {boolean}
   */
  isSpeaking() {
    if (!VoiceSynthesis.isSupported()) {
      return false;
    }
    return window.speechSynthesis.speaking;
  }

  /**
   * Cambia el idioma de la sintesis
   * @param {string} lang - Codigo de idioma (es-ES, en-US)
   */
  setLang(lang) {
    this.lang = lang;
    this._voice = null;
  }

  /**
   * Obtiene las voces disponibles para un idioma
   * @param {string} [lang] - Codigo de idioma (usa el configurado si no se especifica)
   * @returns {SpeechSynthesisVoice[]}
   */
  getVoices(lang) {
    if (!VoiceSynthesis.isSupported()) {
      return [];
    }
    const targetLang = lang || this.lang;
    const langPrefix = targetLang.split('-')[0];
    return window.speechSynthesis.getVoices().filter(
      (voice) => voice.lang.startsWith(langPrefix)
    );
  }

  /**
   * Obtiene la mejor voz disponible para un idioma
   * @param {string} lang
   * @returns {SpeechSynthesisVoice|null}
   * @private
   */
  _getVoice(lang) {
    if (this._voice && this._voice.lang.startsWith(lang.split('-')[0])) {
      return this._voice;
    }

    const voices = window.speechSynthesis.getVoices();
    const langPrefix = lang.split('-')[0];

    // Prioridad: voz exacta > voz del mismo idioma > null
    const exactMatch = voices.find((v) => v.lang === lang);
    if (exactMatch) {
      this._voice = exactMatch;
      return exactMatch;
    }

    const prefixMatch = voices.find((v) => v.lang.startsWith(langPrefix));
    if (prefixMatch) {
      this._voice = prefixMatch;
      return prefixMatch;
    }

    return null;
  }

  /**
   * Libera recursos
   */
  destroy() {
    this.cancel();
  }
}
