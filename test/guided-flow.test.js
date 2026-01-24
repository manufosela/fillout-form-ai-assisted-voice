import { expect } from '@open-wc/testing';
import { GuidedFlow } from '../src/core/GuidedFlow.js';

/** @type {import('../src/core/FormAnalyzer.js').FormSchema} */
const mockSchema = {
  hasValidation: false,
  fields: [
    { name: 'nombre', type: 'text', description: 'Nombre completo', required: true, currentValue: '' },
    { name: 'email', type: 'email', description: 'Correo electronico', required: true, currentValue: '' },
    { name: 'telefono', type: 'tel', description: 'Numero de telefono', required: false, currentValue: '' },
    { name: 'pais', type: 'select', description: 'Pais de residencia', required: true, currentValue: '',
      options: [
        { value: 'ES', label: 'Espana' },
        { value: 'MX', label: 'Mexico' },
      ]
    },
  ],
};

describe('GuidedFlow', () => {
  describe('start()', () => {
    it('should return the first empty field', () => {
      const flow = new GuidedFlow({ lang: 'es' });
      const result = flow.start(mockSchema);

      expect(result).to.not.be.null;
      expect(result.fieldName).to.equal('nombre');
      expect(result.index).to.equal(0);
      expect(result.total).to.equal(4);
    });

    it('should skip filled fields', () => {
      const schema = {
        ...mockSchema,
        fields: [
          { ...mockSchema.fields[0], currentValue: 'Juan' },
          ...mockSchema.fields.slice(1),
        ],
      };
      const flow = new GuidedFlow({ lang: 'es' });
      const result = flow.start(schema);

      expect(result.fieldName).to.equal('email');
      expect(result.index).to.equal(1);
    });

    it('should return null when all fields are filled', () => {
      const schema = {
        ...mockSchema,
        fields: mockSchema.fields.map((f) => ({ ...f, currentValue: 'valor' })),
      };
      const flow = new GuidedFlow({ lang: 'es' });
      const result = flow.start(schema);

      expect(result).to.be.null;
    });
  });

  describe('next()', () => {
    it('should advance to the next empty field', () => {
      const flow = new GuidedFlow({ lang: 'es' });
      flow.start(mockSchema);

      const result = flow.next();
      expect(result).to.not.be.null;
      expect(result.fieldName).to.equal('email');
      expect(result.index).to.equal(1);
    });

    it('should return null when no more empty fields', () => {
      const schema = {
        hasValidation: false,
        fields: [
          { name: 'nombre', type: 'text', description: 'Nombre', required: true, currentValue: '' },
        ],
      };
      const flow = new GuidedFlow({ lang: 'es' });
      flow.start(schema);

      const result = flow.next();
      expect(result).to.be.null;
    });
  });

  describe('previous()', () => {
    it('should go back to the previous field', () => {
      const flow = new GuidedFlow({ lang: 'es' });
      flow.start(mockSchema);
      flow.next();

      const result = flow.previous();
      expect(result.fieldName).to.equal('nombre');
      expect(result.index).to.equal(0);
    });

    it('should stay at first field if already there', () => {
      const flow = new GuidedFlow({ lang: 'es' });
      flow.start(mockSchema);

      const result = flow.previous();
      expect(result.fieldName).to.equal('nombre');
      expect(result.index).to.equal(0);
    });
  });

  describe('skip()', () => {
    it('should skip optional fields', () => {
      const flow = new GuidedFlow({ lang: 'es' });
      flow.start(mockSchema);
      flow.next();
      flow.next();
      // Now at 'telefono' (index 2, optional)

      const result = flow.skip();
      expect(result.skipped).to.be.true;
      expect(result.fieldInfo).to.not.be.null;
      expect(result.fieldInfo.fieldName).to.equal('pais');
    });

    it('should not skip required fields', () => {
      const flow = new GuidedFlow({ lang: 'es' });
      flow.start(mockSchema);
      // At 'nombre' (index 0, required)

      const result = flow.skip();
      expect(result.skipped).to.be.false;
      expect(result.fieldInfo.fieldName).to.equal('nombre');
    });
  });

  describe('parseNavigationCommand()', () => {
    it('should detect "siguiente" in Spanish', () => {
      const flow = new GuidedFlow({ lang: 'es' });
      expect(flow.parseNavigationCommand('siguiente')).to.equal('next');
    });

    it('should detect "saltar" in Spanish', () => {
      const flow = new GuidedFlow({ lang: 'es' });
      expect(flow.parseNavigationCommand('saltar')).to.equal('skip');
    });

    it('should detect "atras" in Spanish', () => {
      const flow = new GuidedFlow({ lang: 'es' });
      expect(flow.parseNavigationCommand('atr\u00e1s')).to.equal('back');
    });

    it('should detect "next" in English', () => {
      const flow = new GuidedFlow({ lang: 'en' });
      expect(flow.parseNavigationCommand('next')).to.equal('next');
    });

    it('should detect "skip" in English', () => {
      const flow = new GuidedFlow({ lang: 'en' });
      expect(flow.parseNavigationCommand('skip')).to.equal('skip');
    });

    it('should detect "back" in English', () => {
      const flow = new GuidedFlow({ lang: 'en' });
      expect(flow.parseNavigationCommand('back')).to.equal('back');
    });

    it('should return null for non-command text', () => {
      const flow = new GuidedFlow({ lang: 'es' });
      expect(flow.parseNavigationCommand('Juan Garcia')).to.be.null;
    });

    it('should be case-insensitive', () => {
      const flow = new GuidedFlow({ lang: 'es' });
      expect(flow.parseNavigationCommand('SIGUIENTE')).to.equal('next');
    });
  });

  describe('isComplete()', () => {
    it('should return false when required fields are empty', () => {
      const flow = new GuidedFlow({ lang: 'es' });
      flow.start(mockSchema);

      expect(flow.isComplete()).to.be.false;
    });

    it('should return true when all required fields have values', () => {
      const schema = {
        ...mockSchema,
        fields: mockSchema.fields.map((f) => ({
          ...f,
          currentValue: f.required ? 'valor' : '',
        })),
      };
      const flow = new GuidedFlow({ lang: 'es' });
      flow.start(schema);

      expect(flow.isComplete()).to.be.true;
    });
  });

  describe('question generation', () => {
    it('should generate Spanish questions by default', () => {
      const flow = new GuidedFlow({ lang: 'es' });
      const result = flow.start(mockSchema);

      expect(result.question).to.include('\u00bfCu\u00e1l es tu');
      expect(result.question).to.include('Nombre completo');
    });

    it('should generate English questions when lang is en', () => {
      const flow = new GuidedFlow({ lang: 'en' });
      const result = flow.start(mockSchema);

      expect(result.question).to.include('What is your');
    });

    it('should include options for select fields', () => {
      const schema = {
        hasValidation: false,
        fields: [
          { name: 'pais', type: 'select', description: 'Pais', required: true, currentValue: '',
            options: [
              { value: 'ES', label: 'Espana' },
              { value: 'MX', label: 'Mexico' },
            ]
          },
        ],
      };
      const flow = new GuidedFlow({ lang: 'es' });
      const result = flow.start(schema);

      expect(result.question).to.include('Opciones:');
      expect(result.question).to.include('Espana');
      expect(result.question).to.include('Mexico');
    });
  });

  describe('updateSchema()', () => {
    it('should update internal fields with new values', () => {
      const flow = new GuidedFlow({ lang: 'es' });
      flow.start(mockSchema);

      const updatedSchema = {
        ...mockSchema,
        fields: [
          { ...mockSchema.fields[0], currentValue: 'Juan' },
          ...mockSchema.fields.slice(1),
        ],
      };
      flow.updateSchema(updatedSchema);

      expect(flow.isComplete()).to.be.false;
    });
  });

  describe('getCurrentField()', () => {
    it('should return current field info', () => {
      const flow = new GuidedFlow({ lang: 'es' });
      flow.start(mockSchema);

      const current = flow.getCurrentField();
      expect(current).to.not.be.null;
      expect(current.fieldName).to.equal('nombre');
    });
  });
});
