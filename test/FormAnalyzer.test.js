import { expect } from '@open-wc/testing';
import { FormAnalyzer } from '../src/core/FormAnalyzer.js';

describe('FormAnalyzer', () => {
  /**
   * @param {string} html
   * @returns {HTMLElement}
   */
  function createContainer(html) {
    const container = document.createElement('div');
    container.innerHTML = html;
    document.body.appendChild(container);
    return container;
  }

  afterEach(() => {
    document.body.innerHTML = '';
  });

  describe('detectForm', () => {
    it('should detect a form inside the container', () => {
      const container = createContainer('<form><input name="test" /></form>');
      const analyzer = new FormAnalyzer(container);

      const form = analyzer.detectForm();

      expect(form).to.be.instanceOf(HTMLFormElement);
    });

    it('should return null if no form exists', () => {
      const container = createContainer('<div>No form here</div>');
      const analyzer = new FormAnalyzer(container);

      const form = analyzer.detectForm();

      expect(form).to.be.null;
    });
  });

  describe('getSchema', () => {
    it('should extract basic input fields', () => {
      const container = createContainer(`
        <form>
          <input type="text" name="nombre" data-description="Nombre completo" required />
          <input type="email" name="email" data-description="Correo electronico" />
        </form>
      `);
      const analyzer = new FormAnalyzer(container);
      const schema = analyzer.getSchema();

      expect(schema).to.not.be.null;
      expect(schema.fields).to.have.length(2);

      expect(schema.fields[0].name).to.equal('nombre');
      expect(schema.fields[0].type).to.equal('text');
      expect(schema.fields[0].description).to.equal('Nombre completo');
      expect(schema.fields[0].required).to.be.true;

      expect(schema.fields[1].name).to.equal('email');
      expect(schema.fields[1].type).to.equal('email');
      expect(schema.fields[1].required).to.be.false;
    });

    it('should extract textarea fields', () => {
      const container = createContainer(`
        <form>
          <textarea name="mensaje" data-description="Tu mensaje"></textarea>
        </form>
      `);
      const analyzer = new FormAnalyzer(container);
      const schema = analyzer.getSchema();

      expect(schema.fields[0].type).to.equal('textarea');
      expect(schema.fields[0].name).to.equal('mensaje');
    });

    it('should extract select fields with options', () => {
      const container = createContainer(`
        <form>
          <select name="pais" data-description="Pais de residencia">
            <option value="">Selecciona</option>
            <option value="ES">Espana</option>
            <option value="MX">Mexico</option>
          </select>
        </form>
      `);
      const analyzer = new FormAnalyzer(container);
      const schema = analyzer.getSchema();

      expect(schema.fields[0].type).to.equal('select');
      expect(schema.fields[0].options).to.have.length(2);
      expect(schema.fields[0].options[0]).to.deep.equal({ value: 'ES', label: 'Espana' });
      expect(schema.fields[0].options[1]).to.deep.equal({ value: 'MX', label: 'Mexico' });
    });

    it('should ignore hidden and submit inputs', () => {
      const container = createContainer(`
        <form>
          <input type="hidden" name="token" value="abc123" />
          <input type="text" name="nombre" />
          <input type="submit" value="Enviar" />
          <button type="submit">Enviar</button>
        </form>
      `);
      const analyzer = new FormAnalyzer(container);
      const schema = analyzer.getSchema();

      expect(schema.fields).to.have.length(1);
      expect(schema.fields[0].name).to.equal('nombre');
    });

    it('should ignore inputs without name attribute', () => {
      const container = createContainer(`
        <form>
          <input type="text" placeholder="Sin nombre" />
          <input type="text" name="con-nombre" />
        </form>
      `);
      const analyzer = new FormAnalyzer(container);
      const schema = analyzer.getSchema();

      expect(schema.fields).to.have.length(1);
      expect(schema.fields[0].name).to.equal('con-nombre');
    });

    it('should capture current values', () => {
      const container = createContainer(`
        <form>
          <input type="text" name="nombre" value="Juan" />
          <select name="pais">
            <option value="ES" selected>Espana</option>
            <option value="MX">Mexico</option>
          </select>
        </form>
      `);
      const analyzer = new FormAnalyzer(container);
      const schema = analyzer.getSchema();

      expect(schema.fields[0].currentValue).to.equal('Juan');
      expect(schema.fields[1].currentValue).to.equal('ES');
    });
  });

  describe('getFieldByName', () => {
    it('should return the field element by name', () => {
      const container = createContainer(`
        <form>
          <input type="text" name="nombre" />
          <input type="email" name="email" />
        </form>
      `);
      const analyzer = new FormAnalyzer(container);
      analyzer.detectForm();

      const field = analyzer.getFieldByName('email');

      expect(field).to.be.instanceOf(HTMLInputElement);
      expect(field.name).to.equal('email');
    });

    it('should return null for non-existent field', () => {
      const container = createContainer('<form><input name="test" /></form>');
      const analyzer = new FormAnalyzer(container);
      analyzer.detectForm();

      const field = analyzer.getFieldByName('noexiste');

      expect(field).to.be.null;
    });
  });

  describe('refreshValues', () => {
    it('should update schema with current field values', () => {
      const container = createContainer(`
        <form>
          <input type="text" name="nombre" value="" />
        </form>
      `);
      const analyzer = new FormAnalyzer(container);
      const schema = analyzer.getSchema();

      expect(schema.fields[0].currentValue).to.equal('');

      // Simular que el usuario escribe
      const input = container.querySelector('input');
      input.value = 'Maria';

      const refreshed = analyzer.refreshValues(schema);

      expect(refreshed.fields[0].currentValue).to.equal('Maria');
    });
  });
});
