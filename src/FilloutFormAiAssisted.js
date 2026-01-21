import { LitElement, html, css } from 'lit';

/**
 * @typedef {'idle' | 'listening' | 'processing' | 'error'} ComponentState
 */

/**
 * @typedef {Object} FormField
 * @property {string} name
 * @property {string} type
 * @property {string} [description]
 * @property {boolean} required
 * @property {string} currentValue
 * @property {Array<{value: string, label: string}>} [options]
 */

/**
 * @typedef {Object} FormSchema
 * @property {FormField[]} fields
 */

/**
 * @typedef {Object} AiResponse
 * @property {Record<string, string>} fieldsToUpdate
 * @property {string} message
 * @property {boolean} isComplete
 */

/**
 * Web Component para rellenar formularios mediante asistencia de voz e IA
 *
 * @element fillout-form-ai-assisted
 *
 * @fires fillout-voice-start - Cuando inicia la grabación de voz
 * @fires fillout-voice-end - Cuando termina la grabación de voz
 * @fires fillout-ai-response - Cuando se recibe respuesta de la IA
 * @fires fillout-field-updated - Cuando se actualiza un campo
 * @fires fillout-form-filled - Cuando se completan todos los campos
 * @fires fillout-error - Cuando ocurre un error
 *
 * @csspart container - Contenedor principal
 * @csspart mic-button - Botón del micrófono
 * @csspart status-text - Texto de estado
 */
export class FilloutFormAiAssisted extends LitElement {
  static styles = css`
    :host {
      display: block;
    }

    .container {
      position: relative;
    }

    .mic-button {
      cursor: pointer;
      border: none;
      background: transparent;
      padding: 8px;
    }

    .mic-button:disabled {
      cursor: not-allowed;
      opacity: 0.5;
    }

    .status-text {
      font-size: 0.875rem;
    }
  `;

  static properties = {
    endpoint: { type: String },
    lang: { type: String },
    voiceEnabled: { type: Boolean, attribute: 'voice-enabled' },
    _state: { state: true },
    _statusMessage: { state: true },
  };

  constructor() {
    super();
    /** @type {string} */
    this.endpoint = '';
    /** @type {string} */
    this.lang = 'es';
    /** @type {boolean} */
    this.voiceEnabled = true;
    /** @type {ComponentState} */
    this._state = 'idle';
    /** @type {string} */
    this._statusMessage = '';
  }

  render() {
    return html`
      <div class="container" part="container">
        <slot></slot>
        <button
          class="mic-button"
          part="mic-button mic-button--${this._state}"
          @click=${this._toggleListening}
          ?disabled=${this._state === 'processing'}
          aria-label=${this._getButtonLabel()}
        >
          <slot name="mic-icon">
            ${this._renderDefaultMicIcon()}
          </slot>
        </button>
        ${this._statusMessage
          ? html`<span class="status-text" part="status-text">${this._statusMessage}</span>`
          : ''}
      </div>
    `;
  }

  /**
   * Renderiza el icono del micrófono por defecto
   * @returns {import('lit').TemplateResult}
   */
  _renderDefaultMicIcon() {
    /** @type {Record<ComponentState, string>} */
    const colors = {
      idle: '#666',
      listening: '#e53935',
      processing: '#fb8c00',
      error: '#d32f2f',
    };

    return html`
      <svg
        width="24"
        height="24"
        viewBox="0 0 24 24"
        fill="${colors[this._state]}"
        xmlns="http://www.w3.org/2000/svg"
      >
        <path
          d="M12 14c1.66 0 3-1.34 3-3V5c0-1.66-1.34-3-3-3S9 3.34 9 5v6c0 1.66 1.34 3 3 3z"
        />
        <path
          d="M17 11c0 2.76-2.24 5-5 5s-5-2.24-5-5H5c0 3.53 2.61 6.43 6 6.92V21h2v-3.08c3.39-.49 6-3.39 6-6.92h-2z"
        />
      </svg>
    `;
  }

  /**
   * Obtiene la etiqueta del botón según el estado
   * @returns {string}
   */
  _getButtonLabel() {
    /** @type {Record<ComponentState, Record<string, string>>} */
    const labels = {
      idle: { es: 'Iniciar grabación', en: 'Start recording' },
      listening: { es: 'Detener grabación', en: 'Stop recording' },
      processing: { es: 'Procesando...', en: 'Processing...' },
      error: { es: 'Error - Reintentar', en: 'Error - Retry' },
    };

    const langKey = this.lang.startsWith('en') ? 'en' : 'es';
    return labels[this._state][langKey];
  }

  /**
   * Alterna el estado de grabación
   */
  _toggleListening() {
    if (this._state === 'idle' || this._state === 'error') {
      this._startListening();
    } else if (this._state === 'listening') {
      this._stopListening();
    }
  }

  /**
   * Inicia la grabación de voz
   */
  _startListening() {
    this._state = 'listening';
    this._dispatchEvent('fillout-voice-start', {});
    // TODO: Implementar VoiceRecognition
  }

  /**
   * Detiene la grabación de voz
   */
  _stopListening() {
    this._state = 'processing';
    this._dispatchEvent('fillout-voice-end', { transcript: '' });
    // TODO: Implementar procesamiento
  }

  /**
   * Despacha un evento personalizado
   * @param {string} name - Nombre del evento
   * @param {Record<string, unknown>} detail - Detalle del evento
   */
  _dispatchEvent(name, detail) {
    this.dispatchEvent(
      new CustomEvent(name, {
        detail,
        bubbles: true,
        composed: true,
      })
    );
  }
}

customElements.define('fillout-form-ai-assisted', FilloutFormAiAssisted);
