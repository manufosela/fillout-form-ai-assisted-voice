import { expect, fixture, html } from '@open-wc/testing';
import '../src/FilloutFormAiAssisted.js';

describe('FilloutFormAiAssisted', () => {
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

  it('should render mic button', async () => {
    const el = await fixture(html`
      <fillout-form-ai-assisted></fillout-form-ai-assisted>
    `);

    const button = el.shadowRoot?.querySelector('.mic-button');
    expect(button).to.exist;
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

  it('should dispatch fillout-voice-start event on button click', async () => {
    const el = await fixture(html`
      <fillout-form-ai-assisted></fillout-form-ai-assisted>
    `);

    let eventFired = false;
    el.addEventListener('fillout-voice-start', () => {
      eventFired = true;
    });

    const button = el.shadowRoot?.querySelector('.mic-button');
    button.click();

    expect(eventFired).to.be.true;
  });
});
