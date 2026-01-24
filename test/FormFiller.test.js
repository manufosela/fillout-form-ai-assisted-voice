import { expect } from '@open-wc/testing';
import { FormFiller } from '../src/core/FormFiller.js';

describe('FormFiller', () => {
  /** @type {HTMLFormElement} */
  let form;

  /**
   * @param {string} html
   * @returns {HTMLFormElement}
   */
  function createForm(html) {
    form = document.createElement('form');
    form.innerHTML = html;
    document.body.appendChild(form);
    return form;
  }

  afterEach(() => {
    document.body.innerHTML = '';
  });

  describe('fillField', () => {
    it('should fill a text input', () => {
      createForm('<input type="text" name="nombre" />');
      const filler = new FormFiller(form);

      const result = filler.fillField('nombre', 'Juan Garcia');

      expect(result.success).to.be.true;
      expect(result.field).to.equal('nombre');
      expect(result.value).to.equal('Juan Garcia');
      expect(form.querySelector('[name="nombre"]').value).to.equal('Juan Garcia');
    });

    it('should fill an email input', () => {
      createForm('<input type="email" name="email" />');
      const filler = new FormFiller(form);

      const result = filler.fillField('email', 'test@example.com');

      expect(result.success).to.be.true;
      expect(form.querySelector('[name="email"]').value).to.equal('test@example.com');
    });

    it('should fill a textarea', () => {
      createForm('<textarea name="mensaje"></textarea>');
      const filler = new FormFiller(form);

      const result = filler.fillField('mensaje', 'Un mensaje largo');

      expect(result.success).to.be.true;
      expect(form.querySelector('[name="mensaje"]').value).to.equal('Un mensaje largo');
    });

    it('should fill a select by value', () => {
      createForm(`
        <select name="pais">
          <option value="">Selecciona</option>
          <option value="ES">Espana</option>
          <option value="MX">Mexico</option>
        </select>
      `);
      const filler = new FormFiller(form);

      const result = filler.fillField('pais', 'ES');

      expect(result.success).to.be.true;
      expect(form.querySelector('[name="pais"]').value).to.equal('ES');
    });

    it('should fill a select by label text', () => {
      createForm(`
        <select name="pais">
          <option value="">Selecciona</option>
          <option value="ES">Espana</option>
          <option value="MX">Mexico</option>
        </select>
      `);
      const filler = new FormFiller(form);

      const result = filler.fillField('pais', 'Mexico');

      expect(result.success).to.be.true;
      expect(form.querySelector('[name="pais"]').value).to.equal('MX');
    });

    it('should fill a select case-insensitive', () => {
      createForm(`
        <select name="pais">
          <option value="ES">Espana</option>
          <option value="MX">Mexico</option>
        </select>
      `);
      const filler = new FormFiller(form);

      filler.fillField('pais', 'es');

      expect(form.querySelector('[name="pais"]').value).to.equal('ES');
    });

    it('should fill a select by partial label match', () => {
      createForm(`
        <select name="pais">
          <option value="">Selecciona un pais</option>
          <option value="ES">Espana (Spain)</option>
          <option value="MX">Mexico (Mexico)</option>
        </select>
      `);
      const filler = new FormFiller(form);

      filler.fillField('pais', 'spain');

      expect(form.querySelector('[name="pais"]').value).to.equal('ES');
    });

    it('should check a checkbox with truthy value', () => {
      createForm('<input type="checkbox" name="acepto" />');
      const filler = new FormFiller(form);

      filler.fillField('acepto', 'true');

      expect(form.querySelector('[name="acepto"]').checked).to.be.true;
    });

    it('should uncheck a checkbox with falsy value', () => {
      createForm('<input type="checkbox" name="acepto" checked />');
      const filler = new FormFiller(form);

      filler.fillField('acepto', 'false');

      expect(form.querySelector('[name="acepto"]').checked).to.be.false;
    });

    it('should recognize various truthy values for checkbox', () => {
      createForm('<input type="checkbox" name="acepto" />');
      const filler = new FormFiller(form);
      const truthy = ['true', '1', 'yes', 'si', 'on', 'checked'];

      truthy.forEach((val) => {
        form.querySelector('[name="acepto"]').checked = false;
        filler.fillField('acepto', val);
        expect(form.querySelector('[name="acepto"]').checked).to.be.true;
      });
    });

    it('should set radio button value', () => {
      createForm(`
        <input type="radio" name="genero" value="M" />
        <input type="radio" name="genero" value="F" />
        <input type="radio" name="genero" value="O" />
      `);
      const filler = new FormFiller(form);

      filler.fillField('genero', 'F');

      const radios = form.querySelectorAll('[name="genero"]');
      expect(radios[0].checked).to.be.false;
      expect(radios[1].checked).to.be.true;
      expect(radios[2].checked).to.be.false;
    });

    it('should return error for non-existent field', () => {
      createForm('<input type="text" name="nombre" />');
      const filler = new FormFiller(form);

      const result = filler.fillField('noexiste', 'valor');

      expect(result.success).to.be.false;
      expect(result.error).to.include('no encontrado');
    });

    it('should dispatch input and change events', () => {
      createForm('<input type="text" name="nombre" />');
      const filler = new FormFiller(form);

      let inputFired = false;
      let changeFired = false;
      const input = form.querySelector('[name="nombre"]');
      input.addEventListener('input', () => { inputFired = true; });
      input.addEventListener('change', () => { changeFired = true; });

      filler.fillField('nombre', 'Juan');

      expect(inputFired).to.be.true;
      expect(changeFired).to.be.true;
    });

    it('should apply highlight class', () => {
      createForm('<input type="text" name="nombre" />');
      const filler = new FormFiller(form, { highlightDuration: 100 });

      filler.fillField('nombre', 'Juan');

      const input = form.querySelector('[name="nombre"]');
      expect(input.classList.contains('fillout-field-updated')).to.be.true;
    });

    it('should remove highlight class after duration', async () => {
      createForm('<input type="text" name="nombre" />');
      const filler = new FormFiller(form, { highlightDuration: 50 });

      filler.fillField('nombre', 'Juan');

      const input = form.querySelector('[name="nombre"]');
      await new Promise((resolve) => setTimeout(resolve, 100));
      expect(input.classList.contains('fillout-field-updated')).to.be.false;
    });

    it('should use custom highlight class', () => {
      createForm('<input type="text" name="nombre" />');
      const filler = new FormFiller(form, { updatedClass: 'custom-highlight' });

      filler.fillField('nombre', 'Juan');

      const input = form.querySelector('[name="nombre"]');
      expect(input.classList.contains('custom-highlight')).to.be.true;
    });
  });

  describe('fillFields', () => {
    it('should fill multiple fields', () => {
      createForm(`
        <input type="text" name="nombre" />
        <input type="email" name="email" />
        <input type="tel" name="telefono" />
      `);
      const filler = new FormFiller(form);

      const results = filler.fillFields({
        nombre: 'Juan',
        email: 'juan@test.com',
        telefono: '+34612345678',
      });

      expect(results).to.have.length(3);
      expect(results.every((r) => r.success)).to.be.true;
      expect(form.querySelector('[name="nombre"]').value).to.equal('Juan');
      expect(form.querySelector('[name="email"]').value).to.equal('juan@test.com');
      expect(form.querySelector('[name="telefono"]').value).to.equal('+34612345678');
    });

    it('should handle partial success', () => {
      createForm(`
        <input type="text" name="nombre" />
        <input type="email" name="email" />
      `);
      const filler = new FormFiller(form);

      const results = filler.fillFields({
        nombre: 'Juan',
        noexiste: 'valor',
        email: 'juan@test.com',
      });

      expect(results).to.have.length(3);
      expect(results[0].success).to.be.true;
      expect(results[1].success).to.be.false;
      expect(results[2].success).to.be.true;
    });
  });
});
