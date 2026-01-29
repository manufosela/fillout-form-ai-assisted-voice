import { expect, fixture, html, aTimeout, waitUntil } from '@open-wc/testing';
import '../src/FilloutFormAiAssisted.js';

describe('FilloutFormAiAssisted', () => {
  describe('basic properties', () => {
    it('should render with default properties', async () => {
      const el = await fixture(html`
        <fillout-form-ai-assisted></fillout-form-ai-assisted>
      `);

      expect(el).to.exist;
      expect(el.lang).to.equal('es');
      expect(el.voiceEnabled).to.be.true;
    });

    it('should accept custom endpoint', async () => {
      const el = await fixture(html`
        <fillout-form-ai-assisted endpoint="https://api.example.com/ai"></fillout-form-ai-assisted>
      `);

      expect(el.endpoint).to.equal('https://api.example.com/ai');
    });

    it('should accept custom lang', async () => {
      const el = await fixture(html`
        <fillout-form-ai-assisted lang="en"></fillout-form-ai-assisted>
      `);

      expect(el.lang).to.equal('en');
    });

    it('should render mic button when backend is available', async () => {
      const originalFetch = window.fetch;
      window.fetch = async () => ({
        ok: true,
        json: async () => ({ status: 'healthy', provider: 'openai', configured: true, issues: [] }),
      });

      const el = await fixture(html`
        <fillout-form-ai-assisted endpoint="http://localhost:3000/api/ai"></fillout-form-ai-assisted>
      `);

      await new Promise((resolve) => requestAnimationFrame(resolve));
      await new Promise((resolve) => requestAnimationFrame(resolve));
      await aTimeout(50);
      await el.updateComplete;

      const button = el.shadowRoot?.querySelector('.mic-button');
      expect(button).to.exist;

      window.fetch = originalFetch;
    });

    it('should slot form content', async () => {
      const el = await fixture(html`
        <fillout-form-ai-assisted>
          <form>
            <input type="text" name="test" />
          </form>
        </fillout-form-ai-assisted>
      `);

      const form = el.querySelector('form');
      expect(form).to.exist;

      const input = el.querySelector('input[name="test"]');
      expect(input).to.exist;
    });
  });

  describe('voice events', () => {
    let MockRecognition;
    let originalSpeechRecognition;
    let originalWebkitSpeechRecognition;
    let originalFetch;

    /** Mock healthy backend response */
    const mockHealthyBackend = () => ({
      ok: true,
      json: async () => ({ status: 'healthy', provider: 'openai', configured: true, issues: [] }),
    });

    beforeEach(() => {
      originalSpeechRecognition = window.SpeechRecognition;
      originalWebkitSpeechRecognition = /** @type {any} */ (window).webkitSpeechRecognition;
      originalFetch = window.fetch;
      MockRecognition = class {
        constructor() {
          this.lang = '';
          this.continuous = false;
          this.interimResults = false;
          this.onresult = null;
          this.onerror = null;
          this.onend = null;
        }

        start() {}
        stop() { if (this.onend) this.onend(); }
        abort() {}
      };
      window.SpeechRecognition = /** @type {any} */ (MockRecognition);
      window.fetch = async () => mockHealthyBackend();
    });

    afterEach(() => {
      window.SpeechRecognition = originalSpeechRecognition;
      window.fetch = originalFetch;
      if (originalWebkitSpeechRecognition) {
        /** @type {any} */ (window).webkitSpeechRecognition = originalWebkitSpeechRecognition;
      }
    });

    /** Espera dos frames para que requestAnimationFrame se complete */
    async function waitForInit() {
      await new Promise((resolve) => requestAnimationFrame(resolve));
      await new Promise((resolve) => requestAnimationFrame(resolve));
      await aTimeout(50);
    }

    it('should dispatch fillout-voice-start event on button click', async () => {
      const el = await fixture(html`
        <fillout-form-ai-assisted endpoint="http://localhost:3000/api/ai"></fillout-form-ai-assisted>
      `);

      await waitForInit();
      await el.updateComplete;

      let eventFired = false;
      el.addEventListener('fillout-voice-start', () => {
        eventFired = true;
      });

      const button = el.shadowRoot?.querySelector('.mic-button');
      button.click();

      expect(eventFired).to.be.true;
    });

    it('should dispatch fillout-error when voice is not supported', async () => {
      window.SpeechRecognition = undefined;
      delete /** @type {any} */ (window).webkitSpeechRecognition;

      const el = await fixture(html`
        <fillout-form-ai-assisted endpoint="http://localhost:3000/api/ai"></fillout-form-ai-assisted>
      `);

      await waitForInit();
      await el.updateComplete;

      let errorEvent = null;
      el.addEventListener('fillout-error', (e) => {
        errorEvent = e;
      });

      const button = el.shadowRoot?.querySelector('.mic-button');
      button.click();

      expect(errorEvent).to.not.be.null;
      expect(errorEvent.detail.type).to.equal('voice-error');
      expect(errorEvent.detail.code).to.equal('not-supported');
    });

    it('should change state to listening when recording starts', async () => {
      const el = await fixture(html`
        <fillout-form-ai-assisted endpoint="http://localhost:3000/api/ai"></fillout-form-ai-assisted>
      `);

      await waitForInit();
      await el.updateComplete;

      const button = el.shadowRoot?.querySelector('.mic-button');
      button.click();

      expect(el._state).to.equal('listening');
    });
  });

  describe('instructions slot', () => {
    it('should hide instructions container when no slot content', async () => {
      const el = await fixture(html`
        <fillout-form-ai-assisted></fillout-form-ai-assisted>
      `);

      await el.updateComplete;
      const container = el.shadowRoot?.querySelector('.instructions-container');
      expect(container).to.exist;
      expect(container.classList.contains('hidden')).to.be.true;
    });

    it('should show instructions container when slot has content', async () => {
      const el = await fixture(html`
        <fillout-form-ai-assisted>
          <div slot="instructions">Diga su nombre y email.</div>
        </fillout-form-ai-assisted>
      `);

      await el.updateComplete;
      await aTimeout(0);
      await el.updateComplete;

      const container = el.shadowRoot?.querySelector('.instructions-container');
      expect(container).to.exist;
      expect(container.classList.contains('hidden')).to.be.false;
    });

    it('should render speak button inside instructions container', async () => {
      const el = await fixture(html`
        <fillout-form-ai-assisted>
          <div slot="instructions">Instrucciones de prueba.</div>
        </fillout-form-ai-assisted>
      `);

      await el.updateComplete;

      const button = el.shadowRoot?.querySelector('.speak-button');
      expect(button).to.exist;
    });

    it('should have readInstructions as a public method', async () => {
      const el = await fixture(html`
        <fillout-form-ai-assisted>
          <div slot="instructions">Texto de prueba.</div>
        </fillout-form-ai-assisted>
      `);

      expect(el.readInstructions).to.be.a('function');
    });

    it('should call speak when readInstructions is invoked', async () => {
      const el = await fixture(html`
        <fillout-form-ai-assisted voice-enabled>
          <div slot="instructions">Texto para leer.</div>
        </fillout-form-ai-assisted>
      `);

      await el.updateComplete;
      await aTimeout(0);

      let spokenText = '';
      el.speak = async (text) => { spokenText = text; };

      await el.readInstructions();
      expect(spokenText.trim()).to.equal('Texto para leer.');
    });

    it('should not speak if instructions slot is empty', async () => {
      const el = await fixture(html`
        <fillout-form-ai-assisted voice-enabled>
        </fillout-form-ai-assisted>
      `);

      await el.updateComplete;

      let spoken = false;
      el.speak = async () => { spoken = true; };

      await el.readInstructions();
      expect(spoken).to.be.false;
    });
  });

  describe('form analysis', () => {
    it('should dispatch fillout-ready event with schema when form is detected', async () => {
      const readyPromise = new Promise((resolve) => {
        document.addEventListener('fillout-ready', (e) => resolve(e), { once: true });
      });

      await fixture(html`
        <fillout-form-ai-assisted>
          <form>
            <input type="text" name="nombre" data-description="Nombre completo" required />
            <input type="email" name="email" data-description="Correo electronico" />
          </form>
        </fillout-form-ai-assisted>
      `);

      const readyEvent = await readyPromise;

      expect(readyEvent).to.not.be.null;
      expect(readyEvent.detail.fieldCount).to.equal(2);
      expect(readyEvent.detail.schema.fields).to.have.length(2);
    });

    it('should dispatch fillout-error when no form is found', async () => {
      const errorPromise = new Promise((resolve) => {
        document.addEventListener('fillout-error', (e) => resolve(e), { once: true });
      });

      await fixture(html`
        <fillout-form-ai-assisted>
          <div>No form here</div>
        </fillout-form-ai-assisted>
      `);

      const errorEvent = await errorPromise;

      expect(errorEvent).to.not.be.null;
      expect(errorEvent.detail.type).to.equal('no-form');
    });

    it('should provide getFormSchema method', async () => {
      const readyPromise = new Promise((resolve) => {
        document.addEventListener('fillout-ready', () => resolve(), { once: true });
      });

      const el = await fixture(html`
        <fillout-form-ai-assisted>
          <form>
            <input type="text" name="nombre" value="Juan" />
          </form>
        </fillout-form-ai-assisted>
      `);

      await readyPromise;

      const schema = el.getFormSchema();
      expect(schema).to.not.be.null;
      expect(schema.fields[0].currentValue).to.equal('Juan');
    });

    it('should provide getForm method', async () => {
      const readyPromise = new Promise((resolve) => {
        document.addEventListener('fillout-ready', () => resolve(), { once: true });
      });

      const el = await fixture(html`
        <fillout-form-ai-assisted>
          <form id="test-form">
            <input type="text" name="nombre" />
          </form>
        </fillout-form-ai-assisted>
      `);

      await readyPromise;

      const form = el.getForm();
      expect(form).to.be.instanceOf(HTMLFormElement);
      expect(form.id).to.equal('test-form');
    });

    it('should provide getField method', async () => {
      const readyPromise = new Promise((resolve) => {
        document.addEventListener('fillout-ready', () => resolve(), { once: true });
      });

      const el = await fixture(html`
        <fillout-form-ai-assisted>
          <form>
            <input type="text" name="nombre" />
            <input type="email" name="email" />
          </form>
        </fillout-form-ai-assisted>
      `);

      await readyPromise;

      const field = el.getField('email');
      expect(field).to.be.instanceOf(HTMLInputElement);
      expect(field.type).to.equal('email');
    });

    it('should extract select options in schema', async () => {
      const readyPromise = new Promise((resolve) => {
        document.addEventListener('fillout-ready', () => resolve(), { once: true });
      });

      const el = await fixture(html`
        <fillout-form-ai-assisted>
          <form>
            <select name="pais" data-description="Pais">
              <option value="">Selecciona</option>
              <option value="ES">Espana</option>
              <option value="MX">Mexico</option>
            </select>
          </form>
        </fillout-form-ai-assisted>
      `);

      await readyPromise;

      const schema = el.getFormSchema();
      expect(schema.fields[0].options).to.have.length(2);
      expect(schema.fields[0].options[0].value).to.equal('ES');
    });
  });

  describe('backend resilience', () => {
    /** Espera dos frames para que requestAnimationFrame se complete */
    async function waitForInit() {
      await new Promise((resolve) => requestAnimationFrame(resolve));
      await new Promise((resolve) => requestAnimationFrame(resolve));
    }

    it('should have _backendStatus property initialized to checking', async () => {
      const el = await fixture(html`
        <fillout-form-ai-assisted></fillout-form-ai-assisted>
      `);

      expect(el._backendStatus).to.be.oneOf(['checking', 'unavailable']);
    });

    it('should set _backendStatus to unavailable when no endpoint is configured', async () => {
      const el = await fixture(html`
        <fillout-form-ai-assisted></fillout-form-ai-assisted>
      `);

      await waitForInit();
      await el.updateComplete;

      expect(el._backendStatus).to.equal('unavailable');
    });

    it('should hide mic button when backend is unavailable', async () => {
      const el = await fixture(html`
        <fillout-form-ai-assisted></fillout-form-ai-assisted>
      `);

      await waitForInit();
      await el.updateComplete;

      const micButton = el.shadowRoot?.querySelector('.mic-button');
      expect(micButton).to.be.null;
    });

    it('should show warning message when backend is unavailable', async () => {
      const el = await fixture(html`
        <fillout-form-ai-assisted></fillout-form-ai-assisted>
      `);

      await waitForInit();
      await el.updateComplete;

      const warning = el.shadowRoot?.querySelector('.backend-warning');
      expect(warning).to.exist;
      expect(warning.textContent).to.include('Servidor de voz no disponible');
    });

    it('should show English warning message when lang is en', async () => {
      const el = await fixture(html`
        <fillout-form-ai-assisted lang="en"></fillout-form-ai-assisted>
      `);

      await waitForInit();
      await el.updateComplete;

      const warning = el.shadowRoot?.querySelector('.backend-warning');
      expect(warning).to.exist;
      expect(warning.textContent).to.include('Voice server unavailable');
    });

    it('should set _backendStatus to unavailable when endpoint health check fails', async () => {
      // Mock fetch para simular un error de conexion
      const originalFetch = window.fetch;
      window.fetch = async () => {
        throw new Error('Connection refused');
      };

      const el = await fixture(html`
        <fillout-form-ai-assisted endpoint="http://localhost:9999/api/ai"></fillout-form-ai-assisted>
      `);

      await waitForInit();
      await aTimeout(100);
      await el.updateComplete;

      expect(el._backendStatus).to.equal('unavailable');

      window.fetch = originalFetch;
    });

    it('should set _backendStatus to misconfigured when health check returns misconfigured', async () => {
      const originalFetch = window.fetch;
      window.fetch = async () => ({
        ok: true,
        json: async () => ({
          status: 'misconfigured',
          provider: 'openai',
          configured: false,
          issues: ['OPENAI_API_KEY no configurada'],
        }),
      });

      const el = await fixture(html`
        <fillout-form-ai-assisted endpoint="http://localhost:3000/api/ai"></fillout-form-ai-assisted>
      `);

      await waitForInit();
      await aTimeout(100);
      await el.updateComplete;

      expect(el._backendStatus).to.equal('misconfigured');
      expect(el._statusMessage).to.include('OPENAI_API_KEY');

      window.fetch = originalFetch;
    });

    it('should show mic button when backend is available', async () => {
      const originalFetch = window.fetch;
      window.fetch = async () => ({
        ok: true,
        json: async () => ({
          status: 'healthy',
          provider: 'openai',
          configured: true,
          issues: [],
        }),
      });

      const el = await fixture(html`
        <fillout-form-ai-assisted endpoint="http://localhost:3000/api/ai"></fillout-form-ai-assisted>
      `);

      await waitForInit();
      await aTimeout(100);
      await el.updateComplete;

      expect(el._backendStatus).to.equal('available');

      const micButton = el.shadowRoot?.querySelector('.mic-button');
      expect(micButton).to.exist;

      const warning = el.shadowRoot?.querySelector('.backend-warning');
      expect(warning).to.be.null;

      window.fetch = originalFetch;
    });
  });
});
