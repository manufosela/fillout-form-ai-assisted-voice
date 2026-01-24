/**
 * @typedef {import('./FormAnalyzer.js').FormSchema} FormSchema
 * @typedef {import('./FormAnalyzer.js').FormField} FormField
 */

/**
 * @typedef {Object} GuidedFieldInfo
 * @property {string} fieldName - Nombre del campo actual
 * @property {string} question - Pregunta generada para el usuario
 * @property {number} index - Indice del campo actual (0-based)
 * @property {number} total - Total de campos a rellenar
 */

/**
 * @typedef {'next' | 'skip' | 'back' | null} NavigationCommand
 */

/**
 * Orquestador del flujo guiado campo a campo
 */
export class GuidedFlow {
  /**
   * @param {Object} options
   * @param {string} [options.lang] - Idioma (es, en)
   */
  constructor(options = {}) {
    /** @type {string} */
    this.lang = options.lang || 'es';
    /** @type {FormField[]} */
    this._fields = [];
    /** @type {number} */
    this._currentIndex = 0;
  }

  /**
   * Inicia el flujo guiado con el schema del formulario
   * @param {FormSchema} schema
   * @returns {GuidedFieldInfo|null} - Info del primer campo vacio o null si no hay campos
   */
  start(schema) {
    this.updateSchema(schema);
    this._currentIndex = 0;
    return this._findNextEmpty(0);
  }

  /**
   * Avanza al siguiente campo vacio
   * @returns {GuidedFieldInfo|null} - Info del siguiente campo o null si completo
   */
  next() {
    return this._findNextEmpty(this._currentIndex + 1);
  }

  /**
   * Retrocede al campo anterior
   * @returns {GuidedFieldInfo|null} - Info del campo anterior o null si es el primero
   */
  previous() {
    if (this._currentIndex <= 0) {
      return this._getFieldInfo(0);
    }
    const prevIndex = this._currentIndex - 1;
    this._currentIndex = prevIndex;
    return this._getFieldInfo(prevIndex);
  }

  /**
   * Salta el campo actual si no es obligatorio
   * @returns {{skipped: boolean, fieldInfo: GuidedFieldInfo|null}}
   */
  skip() {
    const currentField = this._fields[this._currentIndex];
    if (currentField && currentField.required) {
      return { skipped: false, fieldInfo: this._getFieldInfo(this._currentIndex) };
    }
    return { skipped: true, fieldInfo: this.next() };
  }

  /**
   * Detecta comandos de navegacion en el transcript
   * @param {string} transcript
   * @returns {NavigationCommand}
   */
  parseNavigationCommand(transcript) {
    const normalized = transcript.toLowerCase().trim();

    const nextPatterns = this.lang.startsWith('en')
      ? ['next', 'continue', 'go on']
      : ['siguiente', 'continuar', 'adelante'];

    const skipPatterns = this.lang.startsWith('en')
      ? ['skip', 'pass', 'skip it']
      : ['saltar', 'pasar', 'omitir'];

    const backPatterns = this.lang.startsWith('en')
      ? ['back', 'previous', 'go back']
      : ['atr\u00e1s', 'anterior', 'volver'];

    if (nextPatterns.some((p) => normalized === p || normalized.startsWith(p + ' '))) {
      return 'next';
    }
    if (skipPatterns.some((p) => normalized === p || normalized.startsWith(p + ' '))) {
      return 'skip';
    }
    if (backPatterns.some((p) => normalized === p || normalized.startsWith(p + ' '))) {
      return 'back';
    }

    return null;
  }

  /**
   * Verifica si todos los campos obligatorios estan rellenos
   * @returns {boolean}
   */
  isComplete() {
    return this._fields
      .filter((f) => f.required)
      .every((f) => f.currentValue && f.currentValue.trim() !== '');
  }

  /**
   * Actualiza el schema con valores actuales
   * @param {FormSchema} schema
   */
  updateSchema(schema) {
    this._fields = schema.fields || [];
  }

  /**
   * Obtiene la info del campo actual
   * @returns {GuidedFieldInfo|null}
   */
  getCurrentField() {
    return this._getFieldInfo(this._currentIndex);
  }

  /**
   * Obtiene el indice actual
   * @returns {number}
   */
  getCurrentIndex() {
    return this._currentIndex;
  }

  /**
   * Busca el siguiente campo vacio a partir de un indice
   * @param {number} fromIndex
   * @returns {GuidedFieldInfo|null}
   * @private
   */
  _findNextEmpty(fromIndex) {
    for (let i = fromIndex; i < this._fields.length; i++) {
      const field = this._fields[i];
      if (!field.currentValue || field.currentValue.trim() === '') {
        this._currentIndex = i;
        return this._getFieldInfo(i);
      }
    }
    return null;
  }

  /**
   * Genera la info de un campo dado su indice
   * @param {number} index
   * @returns {GuidedFieldInfo|null}
   * @private
   */
  _getFieldInfo(index) {
    if (index < 0 || index >= this._fields.length) {
      return null;
    }
    const field = this._fields[index];
    return {
      fieldName: field.name,
      question: this._generateQuestion(field),
      index,
      total: this._fields.length,
    };
  }

  /**
   * Genera una pregunta natural para el campo
   * @param {FormField} field
   * @returns {string}
   * @private
   */
  _generateQuestion(field) {
    const description = field.description || field.name;

    if (this.lang.startsWith('en')) {
      if (field.type === 'select' && field.options) {
        const optionLabels = field.options.map((o) => o.label).join(', ');
        return `What is your ${description}? Options: ${optionLabels}`;
      }
      return `What is your ${description}?`;
    }

    if (field.type === 'select' && field.options) {
      const optionLabels = field.options.map((o) => o.label).join(', ');
      return `\u00bfCu\u00e1l es tu ${description}? Opciones: ${optionLabels}`;
    }
    return `\u00bfCu\u00e1l es tu ${description}?`;
  }
}
