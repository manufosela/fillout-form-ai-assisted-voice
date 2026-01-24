/**
 * @typedef {Object} AiRequest
 * @property {string} transcript - Transcripcion de voz del usuario
 * @property {import('./FormAnalyzer.js').FormSchema} formSchema - Schema del formulario
 * @property {string} lang - Idioma (es, en)
 */

/**
 * @typedef {Object} AiResponse
 * @property {Record<string, string>} fieldsToUpdate - Campos a actualizar {nombre: valor}
 * @property {string} message - Mensaje de respuesta para el usuario
 * @property {boolean} isComplete - Si el formulario esta completo
 */

/**
 * @typedef {Object} AiConnectorOptions
 * @property {string} endpoint - URL del endpoint de IA
 * @property {string} [lang] - Idioma por defecto
 * @property {Record<string, string>} [headers] - Headers adicionales
 * @property {number} [timeout] - Timeout en ms (default 30000)
 */

/**
 * Cliente HTTP para comunicacion con el endpoint de IA
 */
export class AiConnector {
  /**
   * @param {AiConnectorOptions} options
   */
  constructor(options) {
    /** @type {string} */
    this.endpoint = options.endpoint;
    /** @type {string} */
    this.lang = options.lang || 'es';
    /** @type {Record<string, string>} */
    this.headers = options.headers || {};
    /** @type {number} */
    this.timeout = options.timeout ?? 30000;
  }

  /**
   * Envia la transcripcion y el schema al endpoint de IA
   * @param {string} transcript - Texto del usuario
   * @param {import('./FormAnalyzer.js').FormSchema} formSchema - Schema del formulario
   * @returns {Promise<AiResponse>}
   */
  async sendTranscript(transcript, formSchema) {
    if (!this.endpoint) {
      throw new Error('No endpoint configured');
    }

    /** @type {AiRequest} */
    const payload = {
      transcript,
      formSchema,
      lang: this.lang,
    };

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), this.timeout);

    try {
      const response = await fetch(this.endpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...this.headers,
        },
        body: JSON.stringify(payload),
        signal: controller.signal,
      });

      clearTimeout(timeoutId);

      if (!response.ok) {
        const errorBody = await response.text().catch(() => '');
        throw new AiConnectorError(
          `HTTP ${response.status}: ${response.statusText}`,
          response.status,
          errorBody
        );
      }

      const data = await response.json();
      return this._parseResponse(data);
    } catch (error) {
      clearTimeout(timeoutId);

      if (error instanceof AiConnectorError) {
        throw error;
      }

      if (/** @type {Error} */ (error).name === 'AbortError') {
        throw new AiConnectorError('Request timeout', 408, '');
      }

      throw new AiConnectorError(
        /** @type {Error} */ (error).message || 'Network error',
        0,
        ''
      );
    }
  }

  /**
   * Parsea y valida la respuesta de la IA
   * @param {unknown} data
   * @returns {AiResponse}
   * @private
   */
  _parseResponse(data) {
    if (!data || typeof data !== 'object') {
      throw new AiConnectorError('Invalid response format', 0, JSON.stringify(data));
    }

    const response = /** @type {Record<string, unknown>} */ (data);

    return {
      fieldsToUpdate: /** @type {Record<string, string>} */ (response.fieldsToUpdate) || {},
      message: String(response.message || ''),
      isComplete: Boolean(response.isComplete),
    };
  }

  /**
   * Actualiza el endpoint
   * @param {string} endpoint
   */
  setEndpoint(endpoint) {
    this.endpoint = endpoint;
  }

  /**
   * Actualiza el idioma
   * @param {string} lang
   */
  setLang(lang) {
    this.lang = lang;
  }
}

/**
 * Error especifico del conector IA
 */
export class AiConnectorError extends Error {
  /**
   * @param {string} message
   * @param {number} status - HTTP status code (0 si no aplica)
   * @param {string} body - Body de la respuesta de error
   */
  constructor(message, status, body) {
    super(message);
    this.name = 'AiConnectorError';
    /** @type {number} */
    this.status = status;
    /** @type {string} */
    this.body = body;
  }
}
