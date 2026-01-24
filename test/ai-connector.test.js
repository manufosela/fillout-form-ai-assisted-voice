import { expect } from '@open-wc/testing';
import { AiConnector, AiConnectorError } from '../src/core/AiConnector.js';

/** @type {import('../src/core/FormAnalyzer.js').FormSchema} */
const mockSchema = {
  hasValidation: false,
  fields: [
    { name: 'nombre', type: 'text', description: 'Nombre completo', required: true, currentValue: '' },
    { name: 'email', type: 'email', description: 'Correo electronico', required: true, currentValue: '' },
  ],
};

describe('AiConnector', () => {
  let originalFetch;

  beforeEach(() => {
    originalFetch = window.fetch;
  });

  afterEach(() => {
    window.fetch = originalFetch;
  });

  function mockFetch(responseData, status = 200) {
    window.fetch = async (url, options) => ({
      ok: status >= 200 && status < 300,
      status,
      statusText: status === 200 ? 'OK' : 'Error',
      json: async () => responseData,
      text: async () => JSON.stringify(responseData),
    });
  }

  describe('sendTranscript()', () => {
    it('should send transcript with formSchema and lang', async () => {
      let capturedBody;
      window.fetch = async (url, options) => {
        capturedBody = JSON.parse(options.body);
        return {
          ok: true,
          json: async () => ({ fieldsToUpdate: { nombre: 'Juan' }, message: 'OK', isComplete: false }),
        };
      };

      const connector = new AiConnector({ endpoint: 'http://localhost/api', lang: 'es' });
      await connector.sendTranscript('Me llamo Juan', mockSchema);

      expect(capturedBody.transcript).to.equal('Me llamo Juan');
      expect(capturedBody.formSchema).to.deep.equal(mockSchema);
      expect(capturedBody.lang).to.equal('es');
      expect(capturedBody.mode).to.be.undefined;
      expect(capturedBody.currentField).to.be.undefined;
    });

    it('should parse response correctly', async () => {
      mockFetch({ fieldsToUpdate: { nombre: 'Juan' }, message: 'Perfecto', isComplete: false });

      const connector = new AiConnector({ endpoint: 'http://localhost/api' });
      const result = await connector.sendTranscript('Juan', mockSchema);

      expect(result.fieldsToUpdate).to.deep.equal({ nombre: 'Juan' });
      expect(result.message).to.equal('Perfecto');
      expect(result.isComplete).to.be.false;
      expect(result.rejected).to.be.false;
      expect(result.rejectionReason).to.equal('');
    });

    it('should throw on missing endpoint', async () => {
      const connector = new AiConnector({ endpoint: '' });
      try {
        await connector.sendTranscript('test', mockSchema);
        expect.fail('should have thrown');
      } catch (e) {
        expect(e.message).to.equal('No endpoint configured');
      }
    });

    it('should throw AiConnectorError on HTTP error', async () => {
      mockFetch({ error: 'bad request' }, 400);

      const connector = new AiConnector({ endpoint: 'http://localhost/api' });
      try {
        await connector.sendTranscript('test', mockSchema);
        expect.fail('should have thrown');
      } catch (e) {
        expect(e).to.be.instanceOf(AiConnectorError);
        expect(e.status).to.equal(400);
      }
    });
  });

  describe('sendGuidedTranscript()', () => {
    it('should send with mode=guided and currentField', async () => {
      let capturedBody;
      window.fetch = async (url, options) => {
        capturedBody = JSON.parse(options.body);
        return {
          ok: true,
          json: async () => ({ fieldsToUpdate: { nombre: 'Juan' }, message: 'OK', isComplete: false }),
        };
      };

      const connector = new AiConnector({ endpoint: 'http://localhost/api', lang: 'es' });
      await connector.sendGuidedTranscript('Juan Garcia', mockSchema, 'nombre');

      expect(capturedBody.transcript).to.equal('Juan Garcia');
      expect(capturedBody.formSchema).to.deep.equal(mockSchema);
      expect(capturedBody.lang).to.equal('es');
      expect(capturedBody.mode).to.equal('guided');
      expect(capturedBody.currentField).to.equal('nombre');
    });

    it('should parse rejected response', async () => {
      mockFetch({
        fieldsToUpdate: {},
        message: 'Valor invalido',
        isComplete: false,
        rejected: true,
        rejectionReason: 'No es un email valido',
      });

      const connector = new AiConnector({ endpoint: 'http://localhost/api' });
      const result = await connector.sendGuidedTranscript('abc', mockSchema, 'email');

      expect(result.rejected).to.be.true;
      expect(result.rejectionReason).to.equal('No es un email valido');
      expect(result.fieldsToUpdate).to.deep.equal({});
    });

    it('should parse accepted response', async () => {
      mockFetch({
        fieldsToUpdate: { email: 'juan@test.com' },
        message: 'Perfecto',
        isComplete: false,
        rejected: false,
      });

      const connector = new AiConnector({ endpoint: 'http://localhost/api' });
      const result = await connector.sendGuidedTranscript('juan@test.com', mockSchema, 'email');

      expect(result.rejected).to.be.false;
      expect(result.fieldsToUpdate.email).to.equal('juan@test.com');
    });
  });

  describe('_doFetch() shared behavior', () => {
    it('should include custom headers', async () => {
      let capturedHeaders;
      window.fetch = async (url, options) => {
        capturedHeaders = options.headers;
        return {
          ok: true,
          json: async () => ({ fieldsToUpdate: {}, message: '', isComplete: false }),
        };
      };

      const connector = new AiConnector({
        endpoint: 'http://localhost/api',
        headers: { 'X-Custom': 'value' },
      });
      await connector.sendTranscript('test', mockSchema);

      expect(capturedHeaders['X-Custom']).to.equal('value');
      expect(capturedHeaders['Content-Type']).to.equal('application/json');
    });

    it('should handle invalid response format', async () => {
      mockFetch('not json object');
      window.fetch = async () => ({
        ok: true,
        json: async () => 'not an object',
      });

      const connector = new AiConnector({ endpoint: 'http://localhost/api' });
      try {
        await connector.sendTranscript('test', mockSchema);
        expect.fail('should have thrown');
      } catch (e) {
        expect(e).to.be.instanceOf(AiConnectorError);
        expect(e.message).to.include('Invalid response format');
      }
    });
  });
});
