/**
 * @typedef {Object} FieldOption
 * @property {string} value - Valor de la opcion
 * @property {string} label - Texto visible de la opcion
 */

/**
 * @typedef {Object} ValidationInfo
 * @property {boolean} required - Si el campo es obligatorio (data-required)
 * @property {string} [validateType] - Tipo de validacion (data-tovalidate: email, tel, nif, etc.)
 * @property {string} [info] - Informacion adicional (data-info)
 */

/**
 * @typedef {Object} FormField
 * @property {string} name - Nombre del campo (atributo name)
 * @property {string} type - Tipo del campo (text, email, tel, select, textarea, etc.)
 * @property {string} description - Descripcion del campo (data-description)
 * @property {boolean} required - Si el campo es obligatorio (HTML required o data-required)
 * @property {string} currentValue - Valor actual del campo
 * @property {FieldOption[]} [options] - Opciones disponibles (solo para select)
 * @property {ValidationInfo} [validation] - Informacion de validacion
 */

/**
 * @typedef {Object} FormSchema
 * @property {FormField[]} fields - Lista de campos del formulario
 * @property {boolean} hasValidation - Si el formulario tiene validacion habilitada
 */

/**
 * Analiza un formulario HTML y extrae su schema
 */
export class FormAnalyzer {
  /**
   * @param {HTMLElement} container - Elemento contenedor donde buscar el formulario
   */
  constructor(container) {
    /** @type {HTMLElement} */
    this.container = container;
    /** @type {HTMLFormElement|null} */
    this.form = null;
  }

  /**
   * Detecta el formulario dentro del contenedor
   * @returns {HTMLFormElement|null}
   */
  detectForm() {
    this.form = this.container.querySelector('form');
    return this.form;
  }

  /**
   * Extrae el schema completo del formulario
   * @returns {FormSchema|null}
   */
  getSchema() {
    if (!this.form && !this.detectForm()) {
      return null;
    }

    const fields = this._extractFields();
    const hasValidation = this.form?.getAttribute('data-validate') === 'true';

    return { fields, hasValidation };
  }

  /**
   * Extrae todos los campos del formulario
   * @returns {FormField[]}
   * @private
   */
  _extractFields() {
    if (!this.form) return [];

    const fields = [];
    const elements = this.form.querySelectorAll('input, select, textarea');

    elements.forEach((element) => {
      const field = this._parseField(element);
      if (field) {
        fields.push(field);
      }
    });

    return fields;
  }

  /**
   * Parsea un elemento de formulario individual
   * @param {HTMLInputElement|HTMLSelectElement|HTMLTextAreaElement} element
   * @returns {FormField|null}
   * @private
   */
  _parseField(element) {
    const name = element.getAttribute('name');

    // Ignorar campos sin nombre o campos ocultos/submit
    if (!name) return null;

    const type = this._getFieldType(element);
    if (type === 'hidden' || type === 'submit' || type === 'button') {
      return null;
    }

    // Detectar required de HTML o data-required
    const htmlRequired = element.hasAttribute('required');
    const dataRequired = element.getAttribute('data-required') === 'true';
    const isRequired = htmlRequired || dataRequired;

    /** @type {FormField} */
    const field = {
      name,
      type,
      description: element.getAttribute('data-description') || '',
      required: isRequired,
      currentValue: this._getFieldValue(element),
    };

    // Extraer opciones para select
    if (element.tagName.toLowerCase() === 'select') {
      field.options = this._extractSelectOptions(/** @type {HTMLSelectElement} */ (element));
    }

    // Extraer informacion de validacion
    const validation = this._extractValidation(element, isRequired);
    if (validation) {
      field.validation = validation;
    }

    return field;
  }

  /**
   * Extrae informacion de validacion del elemento
   * @param {HTMLElement} element
   * @param {boolean} isRequired
   * @returns {ValidationInfo|null}
   * @private
   */
  _extractValidation(element, isRequired) {
    const validateType = element.getAttribute('data-tovalidate');
    const info = element.getAttribute('data-info');

    // Si hay algun atributo de validacion, retornar el objeto
    if (isRequired || validateType || info) {
      return {
        required: isRequired,
        ...(validateType && { validateType }),
        ...(info && { info }),
      };
    }

    return null;
  }

  /**
   * Obtiene el tipo de campo
   * @param {HTMLElement} element
   * @returns {string}
   * @private
   */
  _getFieldType(element) {
    const tagName = element.tagName.toLowerCase();

    if (tagName === 'textarea') {
      return 'textarea';
    }

    if (tagName === 'select') {
      return 'select';
    }

    return /** @type {HTMLInputElement} */ (element).type || 'text';
  }

  /**
   * Obtiene el valor actual de un campo
   * @param {HTMLInputElement|HTMLSelectElement|HTMLTextAreaElement} element
   * @returns {string}
   * @private
   */
  _getFieldValue(element) {
    if (element.tagName.toLowerCase() === 'select') {
      return /** @type {HTMLSelectElement} */ (element).value;
    }

    const input = /** @type {HTMLInputElement} */ (element);

    if (input.type === 'checkbox') {
      return input.checked ? 'true' : 'false';
    }

    if (input.type === 'radio') {
      const form = input.form;
      if (form) {
        const checked = form.querySelector(`input[name="${input.name}"]:checked`);
        return checked ? /** @type {HTMLInputElement} */ (checked).value : '';
      }
    }

    return element.value || '';
  }

  /**
   * Extrae las opciones de un elemento select
   * @param {HTMLSelectElement} select
   * @returns {FieldOption[]}
   * @private
   */
  _extractSelectOptions(select) {
    const options = [];

    select.querySelectorAll('option').forEach((option) => {
      // Ignorar opciones sin valor (placeholder)
      if (option.value) {
        options.push({
          value: option.value,
          label: option.textContent?.trim() || option.value,
        });
      }
    });

    return options;
  }

  /**
   * Obtiene un campo por su nombre
   * @param {string} name
   * @returns {HTMLElement|null}
   */
  getFieldByName(name) {
    if (!this.form) return null;
    return this.form.querySelector(`[name="${name}"]`);
  }

  /**
   * Actualiza el schema con los valores actuales
   * @param {FormSchema} schema
   * @returns {FormSchema}
   */
  refreshValues(schema) {
    return {
      ...schema,
      fields: schema.fields.map((field) => {
        const element = this.getFieldByName(field.name);
        return {
          ...field,
          currentValue: element ? this._getFieldValue(/** @type {HTMLInputElement} */ (element)) : field.currentValue,
        };
      }),
    };
  }
}
