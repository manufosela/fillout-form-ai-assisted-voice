import { LitElement, html, css } from 'lit';
import { FormAnalyzer } from './core/FormAnalyzer.js';

/**
 * @typedef {'idle' | 'listening' | 'processing' | 'error'} ComponentState
 */

/**
 * @typedef {import('./core/FormAnalyzer.js').FormSchema} FormSchema
 * @typedef {import('./core/FormAnalyzer.js').FormField} FormField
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
 * @fires fillout-ready - Cuando el componente ha analizado el formulario
 * @fires fillout-voice-start - Cuando inicia la grabacion de voz
 * @fires fillout-voice-end - Cuando termina la grabacion de voz
 * @fires fillout-ai-response - Cuando se recibe respuesta de la IA
 * @fires fillout-field-updated - Cuando se actualiza un campo
 * @fires fillout-form-filled - Cuando se completan todos los campos
 * @fires fillout-error - Cuando ocurre un error
 *
 * @csspart container - Contenedor principal
 * @csspart mic-button - Boton del microfono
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
    /** @type {FormAnalyzer|null} */
    this._formAnalyzer = null;
    /** @type {FormSchema|null} */
    this._formSchema = null;
  }

  connectedCallback() {
    super.connectedCallback();
    // Esperar al siguiente frame para que el slot este disponible
    requestAnimationFrame(() => {
      this._initFormAnalyzer();
    });
  }

  /**
   * Inicializa el analizador de formularios
   * @private
   */
  _initFormAnalyzer() {
    this._formAnalyzer = new FormAnalyzer(this);
    const form = this._formAnalyzer.detectForm();

    if (form) {
      this._formSchema = this._formAnalyzer.getSchema();
      this._dispatchEvent('fillout-ready', {
        schema: this._formSchema,
        fieldCount: this._formSchema?.fields.length || 0,
      });
    } else {
      this._dispatchEvent('fillout-error', {
        type: 'no-form',
        message: this.lang.startsWith('en')
          ? 'No form found inside the component'
          : 'No se encontro ningun formulario dentro del componente',
      });
    }
  }

  /**
   * Obtiene el schema actual del formulario
   * @returns {FormSchema|null}
   */
  getFormSchema() {
    if (this._formAnalyzer && this._formSchema) {
      return this._formAnalyzer.refreshValues(this._formSchema);
    }
    return this._formSchema;
  }

  /**
   * Obtiene el formulario detectado
   * @returns {HTMLFormElement|null}
   */
  getForm() {
    return this._formAnalyzer?.form || null;
  }

  /**
   * Obtiene un campo por su nombre
   * @param {string} name
   * @returns {HTMLElement|null}
   */
  getField(name) {
    return this._formAnalyzer?.getFieldByName(name) || null;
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
   * Renderiza el icono del microfono por defecto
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
   * Obtiene la etiqueta del boton segun el estado
   * @returns {string}
   */
  _getButtonLabel() {
    /** @type {Record<ComponentState, Record<string, string>>} */
    const labels = {
      idle: { es: 'Iniciar grabacion', en: 'Start recording' },
      listening: { es: 'Detener grabacion', en: 'Stop recording' },
      processing: { es: 'Procesando...', en: 'Processing...' },
      error: { es: 'Error - Reintentar', en: 'Error - Retry' },
    };

    const langKey = this.lang.startsWith('en') ? 'en' : 'es';
    return labels[this._state][langKey];
  }

  /**
   * Alterna el estado de grabacion
   */
  _toggleListening() {
    if (this._state === 'idle' || this._state === 'error') {
      this._startListening();
    } else if (this._state === 'listening') {
      this._stopListening();
    }
  }

  /**
   * Inicia la grabacion de voz
   */
  _startListening() {
    this._state = 'listening';
    this._dispatchEvent('fillout-voice-start', {});
    // TODO: Implementar VoiceRecognition
  }

  /**
   * Detiene la grabacion de voz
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
