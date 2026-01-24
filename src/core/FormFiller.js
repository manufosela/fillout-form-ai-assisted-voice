/**
 * @typedef {Object} FieldUpdateResult
 * @property {string} field - Nombre del campo
 * @property {string} value - Valor asignado
 * @property {boolean} success - Si se actualizo correctamente
 * @property {string} [error] - Mensaje de error si fallo
 */

/**
 * @typedef {Object} FormFillerOptions
 * @property {string} [updatedClass] - Clase CSS a aplicar al actualizar (default: 'fillout-field-updated')
 * @property {number} [highlightDuration] - Duracion de la clase en ms (default: 1500)
 */

/**
 * Rellena campos del formulario con valores proporcionados por la IA
 */
export class FormFiller {
  /**
   * @param {HTMLFormElement} form - El formulario a rellenar
   * @param {FormFillerOptions} [options]
   */
  constructor(form, options = {}) {
    /** @type {HTMLFormElement} */
    this.form = form;
    /** @type {string} */
    this.updatedClass = options.updatedClass || 'fillout-field-updated';
    /** @type {number} */
    this.highlightDuration = options.highlightDuration ?? 1500;
  }

  /**
   * Actualiza multiples campos del formulario
   * @param {Record<string, string>} fieldsToUpdate - Mapa de {nombre: valor}
   * @returns {FieldUpdateResult[]} Resultados de cada actualizacion
   */
  fillFields(fieldsToUpdate) {
    /** @type {FieldUpdateResult[]} */
    const results = [];

    for (const [fieldName, value] of Object.entries(fieldsToUpdate)) {
      const result = this.fillField(fieldName, value);
      results.push(result);
    }

    return results;
  }

  /**
   * Actualiza un campo individual del formulario
   * @param {string} fieldName - Nombre del campo (atributo name)
   * @param {string} value - Valor a asignar
   * @returns {FieldUpdateResult}
   */
  fillField(fieldName, value) {
    const element = this.form.querySelector(`[name="${fieldName}"]`);

    if (!element) {
      return {
        field: fieldName,
        value,
        success: false,
        error: `Campo "${fieldName}" no encontrado`,
      };
    }

    try {
      this._setFieldValue(/** @type {HTMLElement} */ (element), value);
      this._dispatchFieldEvents(/** @type {HTMLElement} */ (element));
      this._applyHighlight(/** @type {HTMLElement} */ (element));

      return { field: fieldName, value, success: true };
    } catch (e) {
      return {
        field: fieldName,
        value,
        success: false,
        error: /** @type {Error} */ (e).message,
      };
    }
  }

  /**
   * Asigna el valor a un elemento segun su tipo
   * @param {HTMLElement} element
   * @param {string} value
   * @private
   */
  _setFieldValue(element, value) {
    const tagName = element.tagName.toLowerCase();

    if (tagName === 'select') {
      this._setSelectValue(/** @type {HTMLSelectElement} */ (element), value);
    } else if (tagName === 'textarea') {
      /** @type {HTMLTextAreaElement} */ (element).value = value;
    } else {
      const input = /** @type {HTMLInputElement} */ (element);
      const type = input.type.toLowerCase();

      if (type === 'checkbox') {
        input.checked = this._isTruthyValue(value);
      } else if (type === 'radio') {
        this._setRadioValue(input.name, value);
      } else {
        input.value = value;
      }
    }
  }

  /**
   * Asigna valor a un select, buscando por value o por label
   * @param {HTMLSelectElement} select
   * @param {string} value
   * @private
   */
  _setSelectValue(select, value) {
    // Intentar por valor exacto
    const optionByValue = select.querySelector(`option[value="${value}"]`);
    if (optionByValue) {
      select.value = value;
      return;
    }

    // Intentar por valor case-insensitive
    const options = Array.from(select.options);
    const matchByValue = options.find(
      (opt) => opt.value.toLowerCase() === value.toLowerCase()
    );
    if (matchByValue) {
      select.value = matchByValue.value;
      return;
    }

    // Intentar por texto del label
    const matchByLabel = options.find(
      (opt) => opt.textContent?.trim().toLowerCase() === value.toLowerCase()
    );
    if (matchByLabel) {
      select.value = matchByLabel.value;
      return;
    }

    // Busqueda parcial en label
    const partialMatch = options.find(
      (opt) => opt.textContent?.trim().toLowerCase().includes(value.toLowerCase())
    );
    if (partialMatch) {
      select.value = partialMatch.value;
    }
  }

  /**
   * Asigna valor a un grupo de radio buttons
   * @param {string} name
   * @param {string} value
   * @private
   */
  _setRadioValue(name, value) {
    const radios = this.form.querySelectorAll(`input[type="radio"][name="${name}"]`);
    radios.forEach((radio) => {
      const input = /** @type {HTMLInputElement} */ (radio);
      input.checked = input.value === value;
    });
  }

  /**
   * Determina si un valor representa true
   * @param {string} value
   * @returns {boolean}
   * @private
   */
  _isTruthyValue(value) {
    const truthy = ['true', '1', 'yes', 'si', 'on', 'checked'];
    return truthy.includes(value.toLowerCase().trim());
  }

  /**
   * Despacha eventos input y change en el elemento
   * @param {HTMLElement} element
   * @private
   */
  _dispatchFieldEvents(element) {
    element.dispatchEvent(new Event('input', { bubbles: true }));
    element.dispatchEvent(new Event('change', { bubbles: true }));
  }

  /**
   * Aplica clase CSS de highlight temporal
   * @param {HTMLElement} element
   * @private
   */
  _applyHighlight(element) {
    element.classList.add(this.updatedClass);
    setTimeout(() => {
      element.classList.remove(this.updatedClass);
    }, this.highlightDuration);
  }
}
