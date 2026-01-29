import { LitElement, html, css } from 'lit';
import { FormAnalyzer } from './core/FormAnalyzer.js';
import { VoiceRecognition } from './core/VoiceRecognition.js';
import { VoiceSynthesis } from './core/VoiceSynthesis.js';
import { AiConnector } from './core/AiConnector.js';
import { FormFiller } from './core/FormFiller.js';
import { GuidedFlow } from './core/GuidedFlow.js';
import { ValidateForm } from '@manufosela/automatic-form-validation';

/**
 * @typedef {'idle' | 'listening' | 'processing' | 'asking' | 'error'} ComponentState
 */

/**
 * @typedef {'checking' | 'available' | 'unavailable' | 'misconfigured'} BackendStatus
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
 * @typedef {Object} ValidationOptions
 * @property {string} [warningColor] - Color de los mensajes de advertencia
 * @property {Object} [texts] - Textos personalizados para mensajes
 * @property {string} [texts.requiredField] - Mensaje para campo requerido
 * @property {string} [texts.wrongValue] - Mensaje para valor incorrecto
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
 * @fires fillout-validation-error - Cuando hay errores de validacion
 *
 * @csspart container - Contenedor principal
 * @csspart instructions - Contenedor de instrucciones
 * @csspart speak-button - Boton de altavoz para leer instrucciones
 * @csspart mic-button - Boton del microfono
 * @csspart status-text - Texto de estado
 * @csspart backend-warning - Mensaje de advertencia cuando el backend no esta disponible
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

    .instructions-container {
      display: flex;
      align-items: center;
      gap: 0.5rem;
    }

    .instructions-container.hidden {
      display: none;
    }

    .speak-button {
      cursor: pointer;
      border: none;
      background: transparent;
      padding: 4px;
      flex-shrink: 0;
      display: flex;
      align-items: center;
      justify-content: center;
    }

    .speak-button:hover {
      opacity: 0.7;
    }

    .backend-warning {
      background: #fff3e0;
      color: #e65100;
      padding: 0.5rem 0.75rem;
      border-radius: 4px;
      font-size: 0.875rem;
      margin-bottom: 0.5rem;
    }
  `;

  static properties = {
    endpoint: { type: String },
    lang: { type: String },
    mode: { type: String },
    voiceEnabled: { type: Boolean, attribute: 'voice-enabled' },
    _state: { state: true },
    _statusMessage: { state: true },
    _hasInstructions: { state: true },
    _backendStatus: { state: true },
  };

  constructor() {
    super();
    /** @type {string} */
    this.endpoint = '';
    /** @type {string} */
    this.lang = 'es';
    /** @type {'free' | 'guided'} */
    this.mode = 'free';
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
    /** @type {ValidateForm|null} */
    this._validator = null;
    /** @type {VoiceRecognition|null} */
    this._voiceRecognition = null;
    /** @type {VoiceSynthesis|null} */
    this._voiceSynthesis = null;
    /** @type {AiConnector|null} */
    this._aiConnector = null;
    /** @type {FormFiller|null} */
    this._formFiller = null;
    /** @type {GuidedFlow|null} */
    this._guidedFlow = null;
    /** @type {boolean} */
    this._guidedActive = false;
    /** @type {boolean} */
    this._hasInstructions = false;
    /** @type {BackendStatus} */
    this._backendStatus = 'checking';
  }

  connectedCallback() {
    super.connectedCallback();
    // Esperar al siguiente frame para que el slot este disponible
    requestAnimationFrame(() => {
      this._initFormAnalyzer();
      this._checkBackendHealth().then(() => {
        if (this._backendStatus === 'available') {
          this._initVoice();
        }
      });
    });
  }

  disconnectedCallback() {
    super.disconnectedCallback();
    this._voiceRecognition?.destroy();
    this._voiceSynthesis?.destroy();
  }

  /**
   * Inicializa los modulos de voz y el conector IA
   * @private
   */
  _initVoice() {
    const langCode = this.lang.startsWith('en') ? 'en-US' : 'es-ES';

    if (VoiceRecognition.isSupported()) {
      this._voiceRecognition = new VoiceRecognition({ lang: langCode });
      this._voiceRecognition.setCallbacks({
        onResult: (transcript, isFinal) => {
          if (isFinal) {
            this._statusMessage = transcript;
          } else {
            this._statusMessage = transcript + '...';
          }
          this.requestUpdate();
        },
        onError: (error) => {
          this._state = 'error';
          this._statusMessage = error.message;
          this._dispatchEvent('fillout-error', {
            type: 'voice-error',
            code: error.code,
            message: error.message,
          });
          this.requestUpdate();
        },
        onEnd: (transcript) => {
          this._dispatchEvent('fillout-voice-end', { transcript });
          if (transcript) {
            this._processTranscript(transcript);
          } else {
            this._state = 'idle';
            this._statusMessage = '';
            this.requestUpdate();
          }
        },
      });
    }

    if (this.voiceEnabled && VoiceSynthesis.isSupported()) {
      this._voiceSynthesis = new VoiceSynthesis({ lang: langCode });
    }

    if (this.endpoint) {
      this._aiConnector = new AiConnector({
        endpoint: this.endpoint,
        lang: this.lang,
      });
    }
  }

  /**
   * Inicializa el analizador de formularios y el validador
   * @private
   */
  _initFormAnalyzer() {
    this._formAnalyzer = new FormAnalyzer(this);
    const form = this._formAnalyzer.detectForm();

    if (form) {
      this._formSchema = this._formAnalyzer.getSchema();
      this._formFiller = new FormFiller(form);

      // Inicializar validador si el formulario tiene data-validate="true"
      if (this._formSchema?.hasValidation) {
        this._initValidator();
      }

      this._dispatchEvent('fillout-ready', {
        schema: this._formSchema,
        fieldCount: this._formSchema?.fields.length || 0,
        hasValidation: this._formSchema?.hasValidation || false,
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
   * Inicializa el validador de formularios
   * @param {ValidationOptions} [options] - Opciones de configuracion
   * @private
   */
  _initValidator(options = {}) {
    const defaultTexts = this.lang.startsWith('en')
      ? { requiredField: 'required field', wrongValue: 'invalid value' }
      : { requiredField: 'campo requerido', wrongValue: 'valor incorrecto' };

    this._validator = new ValidateForm(
      (e) => this._onFormSubmit(e),
      {
        scope: this,
        texts: { ...defaultTexts, ...options.texts },
        warningColor: options.warningColor || '#e53935',
      }
    );
  }

  /**
   * Verifica la disponibilidad del backend
   * @returns {Promise<void>}
   * @private
   */
  async _checkBackendHealth() {
    if (!this.endpoint) {
      this._backendStatus = 'unavailable';
      this.requestUpdate();
      return;
    }

    try {
      const healthUrl = this.endpoint.replace(/\/api\/ai\/?$/, '/api/health');
      const response = await fetch(healthUrl, {
        method: 'GET',
        signal: AbortSignal.timeout(5000),
      });

      if (!response.ok) {
        this._backendStatus = 'unavailable';
        this.requestUpdate();
        return;
      }

      const data = await response.json();
      this._backendStatus = data.status === 'healthy' ? 'available' : 'misconfigured';

      if (this._backendStatus === 'misconfigured' && data.issues?.length) {
        this._statusMessage = data.issues.join(', ');
      }
    } catch (error) {
      this._backendStatus = 'unavailable';
    }

    this.requestUpdate();
  }

  /**
   * Obtiene el mensaje de advertencia segun el estado del backend
   * @returns {string}
   * @private
   */
  _getBackendWarningMessage() {
    if (this._backendStatus === 'unavailable') {
      return this.lang.startsWith('en')
        ? 'Voice server unavailable'
        : 'Servidor de voz no disponible';
    }
    if (this._backendStatus === 'misconfigured') {
      return this.lang.startsWith('en')
        ? 'Voice server misconfigured'
        : 'Servidor de voz mal configurado';
    }
    return '';
  }

  /**
   * Callback cuando el formulario se envia correctamente (pasa validacion)
   * @param {Event} e
   * @private
   */
  _onFormSubmit(e) {
    e.preventDefault();
    const form = this.getForm();
    if (form) {
      const formData = new FormData(form);
      const data = Object.fromEntries(formData);
      this._dispatchEvent('fillout-form-submit', { data });
    }
  }

  /**
   * Activa la validacion del formulario manualmente
   * Util si el formulario se modifica dinamicamente
   */
  activateValidation() {
    if (this._validator) {
      this._validator.activateValidation();
    } else if (this._formSchema?.hasValidation) {
      this._initValidator();
    }
  }

  /**
   * Valida un valor contra un tipo de validacion
   * @param {string} value - Valor a validar
   * @param {string} type - Tipo de validacion (email, tel, nif, etc.)
   * @param {HTMLElement} [element] - Elemento opcional para contexto
   * @returns {boolean}
   */
  validate(value, type, element) {
    if (!this._validator) {
      return true;
    }
    return this._validator.validate(value, type, element);
  }

  /**
   * Valida todos los campos del formulario
   * @returns {boolean} - true si todos los campos son validos
   */
  validateAll() {
    if (!this._validator) {
      return true;
    }
    const fieldsOk = this._validator.noEmptyFields();
    const valuesOk = this._validator.validateFields();
    return fieldsOk && valuesOk;
  }

  /**
   * Agrega un validador personalizado
   * @param {string} name - Nombre del validador
   * @param {Function} fn - Funcion de validacion (value, element, validator) => boolean
   */
  addValidator(name, fn) {
    if (this._validator) {
      this._validator.addValidator(name, fn);
    }
  }

  /**
   * Obtiene el validador interno
   * @returns {ValidateForm|null}
   */
  getValidator() {
    return this._validator;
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
    const showMic = this._backendStatus === 'available';
    const showWarning = this._backendStatus === 'unavailable' || this._backendStatus === 'misconfigured';

    return html`
      <div class="container" part="container">
        <div class="instructions-container ${this._hasInstructions ? '' : 'hidden'}" part="instructions">
          <slot name="instructions" @slotchange=${this._handleInstructionsSlotChange}></slot>
          <button
            class="speak-button"
            part="speak-button"
            @click=${this._readInstructions}
            aria-label=${this.lang.startsWith('en') ? 'Read instructions aloud' : 'Leer instrucciones en voz alta'}
          >
            <svg width="20" height="20" viewBox="0 0 24 24" fill="#666" xmlns="http://www.w3.org/2000/svg">
              <path d="M3 9v6h4l5 5V4L7 9H3zm13.5 3c0-1.77-1.02-3.29-2.5-4.03v8.05c1.48-.73 2.5-2.25 2.5-4.02zM14 3.23v2.06c2.89.86 5 3.54 5 6.71s-2.11 5.85-5 6.71v2.06c4.01-.91 7-4.49 7-8.77s-2.99-7.86-7-8.77z"/>
            </svg>
          </button>
        </div>
        <slot></slot>
        ${showWarning ? html`
          <div class="backend-warning" part="backend-warning">
            ${this._getBackendWarningMessage()}
          </div>
        ` : ''}
        ${showMic ? html`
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
        ` : ''}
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
      asking: '#1976d2',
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
      asking: { es: 'Esperando respuesta...', en: 'Waiting for answer...' },
      error: { es: 'Error - Reintentar', en: 'Error - Retry' },
    };

    const langKey = this.lang.startsWith('en') ? 'en' : 'es';
    return labels[this._state][langKey];
  }

  /**
   * Alterna el estado de grabacion
   */
  _toggleListening() {
    if (this.mode === 'guided') {
      this._handleGuidedToggle();
      return;
    }
    if (this._state === 'idle' || this._state === 'error') {
      this._startListening();
    } else if (this._state === 'listening') {
      this._stopListening();
    }
  }

  /**
   * Maneja el toggle del microfono en modo guiado
   * @private
   */
  _handleGuidedToggle() {
    if (this._state === 'listening') {
      this._stopListening();
      return;
    }
    if (this._state === 'processing' || this._state === 'asking') {
      return;
    }
    if (!this._guidedActive) {
      this._startGuidedFlow();
    } else {
      this._startListening();
    }
  }

  /**
   * Inicia el flujo guiado desde el principio
   * @private
   */
  async _startGuidedFlow() {
    const schema = this.getFormSchema();
    if (!schema) return;

    this._guidedFlow = new GuidedFlow({ lang: this.lang });
    const fieldInfo = this._guidedFlow.start(schema);

    if (!fieldInfo) {
      this._dispatchEvent('fillout-guided-complete', {
        filledFields: this._getFilledFieldsMap(),
      });
      return;
    }

    this._guidedActive = true;
    await this._askGuidedField(fieldInfo);
  }

  /**
   * Formula la pregunta del campo guiado y espera respuesta
   * @param {import('./core/GuidedFlow.js').GuidedFieldInfo} fieldInfo
   * @private
   */
  async _askGuidedField(fieldInfo) {
    this._state = 'asking';
    this._statusMessage = fieldInfo.question;
    this.requestUpdate();

    this._dispatchEvent('fillout-guided-ask', {
      fieldName: fieldInfo.fieldName,
      question: fieldInfo.question,
      index: fieldInfo.index,
      total: fieldInfo.total,
    });

    await this.speak(fieldInfo.question);

    this._startListening();
  }

  /**
   * Obtiene un mapa de los campos rellenos
   * @returns {Record<string, string>}
   * @private
   */
  _getFilledFieldsMap() {
    const schema = this.getFormSchema();
    if (!schema) return {};
    /** @type {Record<string, string>} */
    const filled = {};
    schema.fields.forEach((f) => {
      if (f.currentValue) {
        filled[f.name] = f.currentValue;
      }
    });
    return filled;
  }

  /**
   * Inicia la grabacion de voz
   */
  _startListening() {
    if (!this._voiceRecognition) {
      this._dispatchEvent('fillout-error', {
        type: 'voice-error',
        code: 'not-supported',
        message: this.lang.startsWith('en')
          ? 'Speech recognition not supported in this browser'
          : 'Reconocimiento de voz no soportado en este navegador',
      });
      return;
    }

    const started = this._voiceRecognition.start();
    if (started) {
      this._state = 'listening';
      this._statusMessage = this.lang.startsWith('en') ? 'Listening...' : 'Escuchando...';
      this._dispatchEvent('fillout-voice-start', {});
    }
  }

  /**
   * Detiene la grabacion de voz
   */
  _stopListening() {
    if (this._voiceRecognition) {
      this._voiceRecognition.stop();
    }
  }

  /**
   * Procesa la transcripcion: envia a IA, rellena formulario, lee respuesta
   * @param {string} transcript
   * @private
   */
  async _processTranscript(transcript) {
    if (this.mode === 'guided' && this._guidedActive) {
      await this._processGuidedTranscript(transcript);
      return;
    }

    this._state = 'processing';
    this._statusMessage = this.lang.startsWith('en') ? 'Processing...' : 'Procesando...';
    this.requestUpdate();

    if (!this._ensureAiConnector()) return;

    try {
      const schema = this.getFormSchema();
      if (!schema) {
        throw new Error('No form schema available');
      }

      const response = await this._aiConnector.sendTranscript(transcript, schema);
      this._dispatchEvent('fillout-ai-response', { response });

      // Rellenar campos
      if (response.fieldsToUpdate && Object.keys(response.fieldsToUpdate).length > 0) {
        if (this._formFiller) {
          const results = this._formFiller.fillFields(response.fieldsToUpdate);
          results.forEach((result) => {
            if (result.success) {
              this._dispatchEvent('fillout-field-updated', {
                field: result.field,
                value: result.value,
              });
            }
          });

          // Verificar si el formulario esta completo
          if (response.isComplete) {
            const updatedSchema = this.getFormSchema();
            this._dispatchEvent('fillout-form-filled', {
              fields: response.fieldsToUpdate,
              schema: updatedSchema,
            });
          }
        }
      }

      // Leer respuesta con TTS
      if (response.message) {
        this._statusMessage = response.message;
        this.requestUpdate();
        await this.speak(response.message);
      }

      this._state = 'idle';
      this._statusMessage = '';
      this.requestUpdate();
    } catch (error) {
      this._state = 'error';
      this._statusMessage = /** @type {Error} */ (error).message;
      this._dispatchEvent('fillout-error', {
        type: 'ai-error',
        message: /** @type {Error} */ (error).message,
        status: /** @type {any} */ (error).status,
      });
      this.requestUpdate();
    }
  }

  /**
   * Asegura que el AiConnector esta inicializado
   * @returns {boolean} true si esta listo
   * @private
   */
  _ensureAiConnector() {
    if (!this._aiConnector) {
      if (this.endpoint) {
        this._aiConnector = new AiConnector({
          endpoint: this.endpoint,
          lang: this.lang,
        });
      } else {
        this._state = 'error';
        this._statusMessage = this.lang.startsWith('en')
          ? 'No AI endpoint configured'
          : 'No hay endpoint de IA configurado';
        this._dispatchEvent('fillout-error', {
          type: 'no-endpoint',
          message: this._statusMessage,
        });
        this.requestUpdate();
        return false;
      }
    }
    return true;
  }

  /**
   * Procesa la transcripcion en modo guiado
   * @param {string} transcript
   * @private
   */
  async _processGuidedTranscript(transcript) {
    if (!this._guidedFlow) return;

    // Verificar comandos de navegacion
    const command = this._guidedFlow.parseNavigationCommand(transcript);
    if (command) {
      await this._handleGuidedCommand(command);
      return;
    }

    this._state = 'processing';
    this._statusMessage = this.lang.startsWith('en') ? 'Processing...' : 'Procesando...';
    this.requestUpdate();

    if (!this._ensureAiConnector()) return;

    try {
      const schema = this.getFormSchema();
      if (!schema) {
        throw new Error('No form schema available');
      }

      const currentField = this._guidedFlow.getCurrentField();
      if (!currentField) return;

      const response = await this._aiConnector.sendGuidedTranscript(
        transcript,
        schema,
        currentField.fieldName
      );
      this._dispatchEvent('fillout-ai-response', { response });

      if (response.rejected) {
        // Repetir la pregunta con el mensaje de rechazo
        const message = response.message || (this.lang.startsWith('en')
          ? 'Invalid value, please try again.'
          : 'Valor no valido, por favor intentalo de nuevo.');
        this._statusMessage = message;
        this.requestUpdate();
        await this.speak(message);
        await this._askGuidedField(currentField);
        return;
      }

      // Rellenar el campo
      if (response.fieldsToUpdate && Object.keys(response.fieldsToUpdate).length > 0) {
        if (this._formFiller) {
          const results = this._formFiller.fillFields(response.fieldsToUpdate);
          results.forEach((result) => {
            if (result.success) {
              this._dispatchEvent('fillout-field-updated', {
                field: result.field,
                value: result.value,
              });
            }
          });
        }
      }

      // Leer confirmacion
      if (response.message) {
        this._statusMessage = response.message;
        this.requestUpdate();
        await this.speak(response.message);
      }

      // Actualizar schema y avanzar
      const updatedSchema = this.getFormSchema();
      if (updatedSchema) {
        this._guidedFlow.updateSchema(updatedSchema);
      }

      const nextField = this._guidedFlow.next();
      if (!nextField || this._guidedFlow.isComplete()) {
        this._guidedActive = false;
        this._state = 'idle';
        this._statusMessage = '';
        this.requestUpdate();
        this._dispatchEvent('fillout-guided-complete', {
          filledFields: this._getFilledFieldsMap(),
        });
      } else {
        await this._askGuidedField(nextField);
      }
    } catch (error) {
      this._state = 'error';
      this._statusMessage = /** @type {Error} */ (error).message;
      this._dispatchEvent('fillout-error', {
        type: 'ai-error',
        message: /** @type {Error} */ (error).message,
        status: /** @type {any} */ (error).status,
      });
      this.requestUpdate();
    }
  }

  /**
   * Maneja un comando de navegacion en modo guiado
   * @param {'next' | 'skip' | 'back'} command
   * @private
   */
  async _handleGuidedCommand(command) {
    if (!this._guidedFlow) return;

    /** @type {import('./core/GuidedFlow.js').GuidedFieldInfo|null} */
    let fieldInfo = null;

    switch (command) {
      case 'next': {
        fieldInfo = this._guidedFlow.next();
        break;
      }
      case 'skip': {
        const result = this._guidedFlow.skip();
        if (!result.skipped) {
          const msg = this.lang.startsWith('en')
            ? 'This field is required and cannot be skipped.'
            : 'Este campo es obligatorio y no se puede saltar.';
          await this.speak(msg);
          await this._askGuidedField(result.fieldInfo);
          return;
        }
        fieldInfo = result.fieldInfo;
        break;
      }
      case 'back': {
        fieldInfo = this._guidedFlow.previous();
        break;
      }
    }

    if (!fieldInfo) {
      this._guidedActive = false;
      this._state = 'idle';
      this._statusMessage = '';
      this.requestUpdate();
      this._dispatchEvent('fillout-guided-complete', {
        filledFields: this._getFilledFieldsMap(),
      });
    } else {
      await this._askGuidedField(fieldInfo);
    }
  }

  /**
   * Sintetiza texto a voz
   * @param {string} text - Texto a hablar
   * @returns {Promise<void>}
   */
  async speak(text) {
    if (this._voiceSynthesis && this.voiceEnabled) {
      await this._voiceSynthesis.speak(text);
    }
  }

  /**
   * Maneja el cambio del slot de instrucciones para mostrar/ocultar el contenedor
   * @param {Event} e
   * @private
   */
  _handleInstructionsSlotChange(e) {
    const slot = /** @type {HTMLSlotElement} */ (e.target);
    const nodes = slot.assignedNodes({ flatten: true });
    this._hasInstructions = nodes.some(
      (node) => node.nodeType === Node.ELEMENT_NODE || (node.nodeType === Node.TEXT_NODE && node.textContent?.trim())
    );
  }

  /**
   * Handler interno del boton de altavoz
   * @private
   */
  _readInstructions() {
    this.readInstructions();
  }

  /**
   * Lee el contenido del slot de instrucciones en voz alta
   * @returns {Promise<void>}
   */
  async readInstructions() {
    const slot = this.shadowRoot?.querySelector('slot[name="instructions"]');
    if (!slot) return;
    const nodes = /** @type {HTMLSlotElement} */ (slot).assignedNodes({ flatten: true });
    const text = nodes.map((n) => n.textContent).join(' ').trim();
    if (text) {
      await this.speak(text);
    }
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
