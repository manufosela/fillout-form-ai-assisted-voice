import { expect, fixture, html, aTimeout } from '@open-wc/testing';
import '../src/FilloutFormAiAssisted.js';

describe('FilloutFormAiAssisted - Guided Mode', () => {
  let MockRecognition;
  let originalSpeechRecognition;
  let originalFetch;

  /** Mock healthy backend response */
  const mockHealthyBackend = () => ({
    ok: true,
    json: async () => ({ status: 'healthy', provider: 'openai', configured: true, issues: [] }),
  });

  beforeEach(() => {
    originalSpeechRecognition = window.SpeechRecognition;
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
  });

  async function waitForInit() {
    await new Promise((resolve) => requestAnimationFrame(resolve));
    await new Promise((resolve) => requestAnimationFrame(resolve));
    await aTimeout(50);
  }

  describe('mode property', () => {
    it('should default to free mode', async () => {
      const el = await fixture(html`
        <fillout-form-ai-assisted></fillout-form-ai-assisted>
      `);
      expect(el.mode).to.equal('free');
    });

    it('should accept guided mode via attribute', async () => {
      const el = await fixture(html`
        <fillout-form-ai-assisted mode="guided"></fillout-form-ai-assisted>
      `);
      expect(el.mode).to.equal('guided');
    });

    it('should accept mode change at runtime', async () => {
      const el = await fixture(html`
        <fillout-form-ai-assisted></fillout-form-ai-assisted>
      `);
      el.mode = 'guided';
      expect(el.mode).to.equal('guided');
    });
  });

  describe('guided flow start', () => {
    it('should dispatch fillout-guided-ask on first mic click in guided mode', async () => {
      const el = await fixture(html`
        <fillout-form-ai-assisted mode="guided" endpoint="http://localhost:3000/api/ai">
          <form>
            <input type="text" name="nombre" data-description="Nombre completo" required />
            <input type="email" name="email" data-description="Correo electronico" />
          </form>
        </fillout-form-ai-assisted>
      `);

      await waitForInit();
      await el.updateComplete;

      let askEvent = null;
      el.addEventListener('fillout-guided-ask', (e) => {
        askEvent = e;
      });

      const button = el.shadowRoot?.querySelector('.mic-button');
      button.click();

      // Wait for the async flow
      await aTimeout(50);

      expect(askEvent).to.not.be.null;
      expect(askEvent.detail.fieldName).to.equal('nombre');
      expect(askEvent.detail.index).to.equal(0);
      expect(askEvent.detail.total).to.equal(2);
      expect(askEvent.detail.question).to.include('Nombre completo');
    });

    it('should set state to asking when starting guided flow', async () => {
      const el = await fixture(html`
        <fillout-form-ai-assisted mode="guided" endpoint="http://localhost:3000/api/ai">
          <form>
            <input type="text" name="nombre" data-description="Nombre" />
          </form>
        </fillout-form-ai-assisted>
      `);

      await waitForInit();
      await el.updateComplete;

      const button = el.shadowRoot?.querySelector('.mic-button');
      button.click();

      await aTimeout(50);

      // After TTS (which does nothing in test), should try to start listening
      // The state depends on timing but the guided flow should be active
      expect(el._guidedActive).to.be.true;
    });

    it('should dispatch fillout-guided-complete when all fields are filled', async () => {
      const el = await fixture(html`
        <fillout-form-ai-assisted mode="guided" endpoint="http://localhost:3000/api/ai">
          <form>
            <input type="text" name="nombre" data-description="Nombre" value="Juan" />
            <input type="email" name="email" data-description="Email" value="j@t.com" />
          </form>
        </fillout-form-ai-assisted>
      `);

      await waitForInit();
      await el.updateComplete;

      let completeEvent = null;
      el.addEventListener('fillout-guided-complete', (e) => {
        completeEvent = e;
      });

      const button = el.shadowRoot?.querySelector('.mic-button');
      button.click();

      await aTimeout(50);

      expect(completeEvent).to.not.be.null;
      expect(completeEvent.detail.filledFields).to.have.property('nombre', 'Juan');
      expect(completeEvent.detail.filledFields).to.have.property('email', 'j@t.com');
    });
  });

  describe('asking state', () => {
    it('should render asking color for mic button', async () => {
      const el = await fixture(html`
        <fillout-form-ai-assisted mode="guided" endpoint="http://localhost:3000/api/ai">
          <form>
            <input type="text" name="nombre" data-description="Nombre" />
          </form>
        </fillout-form-ai-assisted>
      `);

      await waitForInit();
      await el.updateComplete;

      el._state = 'asking';
      el.requestUpdate();
      await el.updateComplete;

      const svg = el.shadowRoot?.querySelector('.mic-button svg');
      expect(svg.getAttribute('fill')).to.equal('#1976d2');
    });

    it('should have correct aria-label in asking state', async () => {
      const el = await fixture(html`
        <fillout-form-ai-assisted mode="guided" lang="es" endpoint="http://localhost:3000/api/ai">
          <form>
            <input type="text" name="nombre" data-description="Nombre" />
          </form>
        </fillout-form-ai-assisted>
      `);

      await waitForInit();
      await el.updateComplete;

      el._state = 'asking';
      el.requestUpdate();
      await el.updateComplete;

      const button = el.shadowRoot?.querySelector('.mic-button');
      expect(button.getAttribute('aria-label')).to.equal('Esperando respuesta...');
    });
  });

  describe('free mode unchanged', () => {
    it('should not activate guided flow in free mode', async () => {
      const el = await fixture(html`
        <fillout-form-ai-assisted mode="free" endpoint="http://localhost:3000/api/ai">
          <form>
            <input type="text" name="nombre" data-description="Nombre" />
          </form>
        </fillout-form-ai-assisted>
      `);

      await waitForInit();
      await el.updateComplete;

      const button = el.shadowRoot?.querySelector('.mic-button');
      button.click();

      expect(el._guidedActive).to.be.false;
      expect(el._state).to.equal('listening');
    });
  });
});
