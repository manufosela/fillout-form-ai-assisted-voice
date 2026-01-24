import { expect } from '@open-wc/testing';
import { AiConnector, AiConnectorError } from '../src/core/AiConnector.js';

describe('AiConnector', () => {
  let originalFetch;
  /** @type {AiConnector} */
  let connector;

  const mockSchema = {
    fields: [
      { name: 'nombre', type: 'text', description: 'Nombre', required: true, currentValue: '' },
      { name: 'email', type: 'email', description: 'Email', required: true, currentValue: '' },
    ],
    hasValidation: false,
  };

  beforeEach(() => {
    originalFetch = window.fetch;
    connector = new AiConnector({ endpoint: 'https://api.example.com/ai' });
  });

  afterEach(() => {
    window.fetch = originalFetch;
  });

  /**
   * @param {Object} body
   * @param {number} [status]
   */
  function mockFetchSuccess(body, status = 200) {
    window.fetch = /** @type {any} */ (async (url, options) => ({
      ok: status >= 200 && status < 300,
      status,
      statusText: status === 200 ? 'OK' : 'Error',
      json: async () => body,
      text: async () => JSON.stringify(body),
    }));
  }

  /**
   * @param {number} status
   * @param {string} [body]
   */
  function mockFetchError(status, body = '') {
    window.fetch = /** @type {any} */ (async () => ({
      ok: false,
      status,
      statusText: 'Error',
      json: async () => ({}),
      text: async () => body,
    }));
  }

  describe('constructor', () => {
    it('should set endpoint and default options', () => {
      expect(connector.endpoint).to.equal('https://api.example.com/ai');
      expect(connector.lang).to.equal('es');
      expect(connector.timeout).to.equal(30000);
    });

    it('should accept custom options', () => {
      const custom = new AiConnector({
        endpoint: 'https://api.test.com',
        lang: 'en',
        headers: { 'X-API-Key': 'test' },
        timeout: 5000,
      });

      expect(custom.lang).to.equal('en');
      expect(custom.headers['X-API-Key']).to.equal('test');
      expect(custom.timeout).to.equal(5000);
    });
  });

  describe('sendTranscript', () => {
    it('should send POST request with correct payload', async () => {
      let capturedRequest = null;
      window.fetch = /** @type {any} */ (async (url, options) => {
        capturedRequest = { url, options };
        return {
          ok: true,
          status: 200,
          json: async () => ({ fieldsToUpdate: {}, message: '', isComplete: false }),
        };
      });

      await connector.sendTranscript('mi nombre es Juan', mockSchema);

      expect(capturedRequest.url).to.equal('https://api.example.com/ai');
      expect(capturedRequest.options.method).to.equal('POST');

      const body = JSON.parse(capturedRequest.options.body);
      expect(body.transcript).to.equal('mi nombre es Juan');
      expect(body.formSchema).to.deep.equal(mockSchema);
      expect(body.lang).to.equal('es');
    });

    it('should include Content-Type and custom headers', async () => {
      const customConnector = new AiConnector({
        endpoint: 'https://api.test.com',
        headers: { 'X-Custom': 'value' },
      });

      let capturedHeaders = null;
      window.fetch = /** @type {any} */ (async (url, options) => {
        capturedHeaders = options.headers;
        return {
          ok: true,
          status: 200,
          json: async () => ({ fieldsToUpdate: {}, message: '', isComplete: false }),
        };
      });

      await customConnector.sendTranscript('test', mockSchema);

      expect(capturedHeaders['Content-Type']).to.equal('application/json');
      expect(capturedHeaders['X-Custom']).to.equal('value');
    });

    it('should parse valid response', async () => {
      mockFetchSuccess({
        fieldsToUpdate: { nombre: 'Juan Garcia', email: 'juan@test.com' },
        message: 'He rellenado nombre y email',
        isComplete: false,
      });

      const result = await connector.sendTranscript('me llamo Juan', mockSchema);

      expect(result.fieldsToUpdate.nombre).to.equal('Juan Garcia');
      expect(result.fieldsToUpdate.email).to.equal('juan@test.com');
      expect(result.message).to.equal('He rellenado nombre y email');
      expect(result.isComplete).to.be.false;
    });

    it('should handle response with missing optional fields', async () => {
      mockFetchSuccess({ message: 'No entendi' });

      const result = await connector.sendTranscript('asdfgh', mockSchema);

      expect(result.fieldsToUpdate).to.deep.equal({});
      expect(result.message).to.equal('No entendi');
      expect(result.isComplete).to.be.false;
    });

    it('should throw AiConnectorError on HTTP error', async () => {
      mockFetchError(500, 'Internal Server Error');

      try {
        await connector.sendTranscript('test', mockSchema);
        expect.fail('Should have thrown');
      } catch (e) {
        expect(e).to.be.instanceOf(AiConnectorError);
        expect(e.status).to.equal(500);
        expect(e.message).to.include('500');
      }
    });

    it('should throw AiConnectorError on network error', async () => {
      window.fetch = /** @type {any} */ (async () => {
        throw new TypeError('Failed to fetch');
      });

      try {
        await connector.sendTranscript('test', mockSchema);
        expect.fail('Should have thrown');
      } catch (e) {
        expect(e).to.be.instanceOf(AiConnectorError);
        expect(e.status).to.equal(0);
        expect(e.message).to.include('Failed to fetch');
      }
    });

    it('should throw error when no endpoint configured', async () => {
      const noEndpoint = new AiConnector({ endpoint: '' });

      try {
        await noEndpoint.sendTranscript('test', mockSchema);
        expect.fail('Should have thrown');
      } catch (e) {
        expect(e.message).to.include('No endpoint');
      }
    });

    it('should throw on invalid response format', async () => {
      mockFetchSuccess(null);

      try {
        await connector.sendTranscript('test', mockSchema);
        expect.fail('Should have thrown');
      } catch (e) {
        expect(e).to.be.instanceOf(AiConnectorError);
        expect(e.message).to.include('Invalid response');
      }
    });
  });

  describe('setEndpoint', () => {
    it('should update the endpoint', () => {
      connector.setEndpoint('https://new-api.com/ai');
      expect(connector.endpoint).to.equal('https://new-api.com/ai');
    });
  });

  describe('setLang', () => {
    it('should update the lang', () => {
      connector.setLang('en');
      expect(connector.lang).to.equal('en');
    });
  });
});
