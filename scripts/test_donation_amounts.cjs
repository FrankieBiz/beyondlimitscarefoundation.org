const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { join } = require('node:path');
const { runInNewContext } = require('node:vm');

const baseHref = 'https://example.org/donate';
const attributes = new Map();
const input = Object.assign(new EventTarget(), {
  value: '',
  getAttribute: (name) => attributes.get(name),
  setAttribute: (name, value) => attributes.set(name, value),
});
const error = { hidden: true };
const previousAmount = { textContent: '' };
const custom = {
  querySelector: (selector) => ({
    input,
    '.donate-custom-error': error,
    '[data-donate-previous-amount]': previousAmount,
  })[selector],
};
const group = Object.assign(new EventTarget(), {
  querySelector: (selector) => selector === '[data-donate-custom]' ? custom : { value: 'custom' },
});
const label = { textContent: 'Donate' };
let clicks = 0;
const linkAttributes = new Map([['href', baseHref]]);
const link = Object.assign(new EventTarget(), {
  getAttribute: (name) => linkAttributes.get(name) ?? null,
  setAttribute: (name, value) => linkAttributes.set(name, value),
  removeAttribute: (name) => linkAttributes.delete(name),
  querySelector: () => label,
  click: () => { clicks += 1; },
});
Object.defineProperty(link, 'href', {
  get: () => link.getAttribute('href') ?? '',
  set: (value) => link.setAttribute('href', value),
});

runInNewContext(readFileSync(join(__dirname, '../js/v2-main.js'), 'utf8'), {
  URL,
  window: {
    location: new URL('https://example.org/'),
    matchMedia: () => ({ matches: false }),
    addEventListener() {},
  },
  document: {
    addEventListener: (_, initialize) => initialize(),
    getElementById: () => null,
    querySelectorAll: () => [],
    querySelector: (selector) => ({
      '[data-donate-amounts]': group,
      '[data-donate-link]': link,
    })[selector],
    createElement: () => Object.assign(new EventTarget(), { setAttribute() {} }),
    body: { appendChild() {} },
  },
});

for (const [value, expected] of [
  ['1,250', '1250'],
  ['25,50', null],
  ['$1,250.50', '1250.5'],
  ['42.50', '42.5'],
  ['12,3', null],
]) {
  const previousLabel = label.textContent;
  input.value = value;
  input.dispatchEvent(new Event('input'));
  assert.equal(error.hidden, expected !== null, value);
  assert.equal(attributes.get('aria-invalid'), String(expected === null), value);
  if (expected === null) {
    assert.equal(link.getAttribute('href'), null, value);
    assert.equal(link.getAttribute('aria-disabled'), 'true', value);
    assert.equal(label.textContent, 'Correct amount to continue', value);
    assert.equal(previousAmount.textContent, previousLabel.replace('Donate ', ' Last valid amount: ') + '.', value);
    const enter = Object.assign(new Event('keydown', { cancelable: true }), { key: 'Enter' });
    input.dispatchEvent(enter);
    assert.equal(enter.defaultPrevented, true, value);
    assert.equal(clicks, 0, value);
    assert.equal(link.dispatchEvent(new Event('click', { cancelable: true })), false, value);
    const middleClick = Object.assign(new Event('auxclick', { cancelable: true }), { button: 1 });
    assert.equal(link.dispatchEvent(middleClick), false, value);
  } else {
    assert.equal(link.getAttribute('aria-disabled'), null, value);
    assert.equal(new URL(link.href).searchParams.get('amount'), expected, value);
  }
}

console.log('Donation amount regression checks passed.');
