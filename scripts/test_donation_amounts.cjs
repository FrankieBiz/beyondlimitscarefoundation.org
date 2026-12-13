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
const custom = { querySelector: (selector) => selector === 'input' ? input : error };
const group = Object.assign(new EventTarget(), {
  querySelector: (selector) => selector === '[data-donate-custom]' ? custom : { value: 'custom' },
});
const label = { textContent: 'Donate' };
let clicks = 0;
const link = Object.assign(new EventTarget(), {
  href: baseHref,
  querySelector: () => label,
  click: () => { clicks += 1; },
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
  ['25,50', null],
  ['1,250', '1250'],
  ['$1,250.50', '1250.5'],
  ['42.50', '42.5'],
  ['12,3', null],
]) {
  const previousHref = link.href;
  input.value = value;
  input.dispatchEvent(new Event('input'));
  assert.equal(error.hidden, expected !== null, value);
  assert.equal(attributes.get('aria-invalid'), String(expected === null), value);
  if (expected === null) {
    assert.equal(link.href, previousHref, value);
    const enter = Object.assign(new Event('keydown', { cancelable: true }), { key: 'Enter' });
    input.dispatchEvent(enter);
    assert.equal(enter.defaultPrevented, true, value);
    assert.equal(clicks, 0, value);
    assert.equal(link.dispatchEvent(new Event('click', { cancelable: true })), false, value);
  } else {
    assert.equal(new URL(link.href).searchParams.get('amount'), expected, value);
  }
}

console.log('Donation amount regression checks passed.');
