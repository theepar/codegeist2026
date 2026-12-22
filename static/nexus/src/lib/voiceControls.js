const INTERACTIVE = 'button, a[href], input, textarea';
const TEXT_TYPES = new Set(['text', 'search', 'url', 'email']);
const MAJOR = 'dialog [type="submit"]:not([data-voice="direct"]), .btn-danger, [data-voice="confirm"]';
const MAX_NAME = 120;
const MAX_CONTEXT = 160;
const MAX_DETAILS = 6;
const STEP_MS = 100;

const tidy = text => (text ?? '').replace(/\s+/g, ' ').trim();
const wordsOf = element => tidy(element?.innerText);
const labelled = element => (element.getAttribute('aria-labelledby') ?? '').split(' ').map(id => wordsOf(document.getElementById(id)) || tidy(document.getElementById(id)?.textContent)).join(' ').trim();
const visible = element => element.checkVisibility({ visibilityProperty: true });

export const topDialog = () => [...document.querySelectorAll('dialog[open]')].at(-1) ?? null;

function kindOf(element) {
  if (element.getAttribute('role') === 'combobox') return 'choice';
  if (element.tagName === 'TEXTAREA' || (element.tagName === 'INPUT' && TEXT_TYPES.has(element.type))) return 'text';
  return 'button';
}

function namesOf(element) {
  const label = element.labels?.[0];
  const text = element.tagName === 'INPUT' || element.tagName === 'TEXTAREA' ? '' : wordsOf(element);
  const names = [
    labelled(element), element.getAttribute('aria-label'), wordsOf(label?.querySelector('.field-label')) || wordsOf(label),
    ...(element.getAttribute('role') === 'combobox' ? [] : [text, text.replace(/\s\d+$/, ''), wordsOf(element.querySelector('strong')), element.title]),
  ];
  return [...new Set(names.map(tidy).filter(Boolean).map(name => name.slice(0, MAX_NAME)))];
}

const optionsOf = element => [...document.getElementById(element.getAttribute('aria-controls'))?.children ?? []];
const optionName = option => tidy(option.querySelector('span')?.textContent);

function contextOf(element, names) {
  const text = wordsOf(element.closest('li, .stat, .hero, .next-step'));
  return text && !names.includes(text) ? text.slice(0, MAX_CONTEXT) : '';
}

function valueOf(element, kind) {
  if (kind === 'text') return element.value;
  if (kind === 'choice') return wordsOf(element);
  return element.type === 'radio' || element.type === 'checkbox' ? (element.checked ? 'on' : 'off') : '';
}

function describe(element, id) {
  const kind = kindOf(element);
  const names = namesOf(element);
  return {
    id, element, kind, names,
    label: wordsOf(element) || names[0],
    enabled: !element.disabled,
    major: element.matches(MAJOR),
    changes: element.matches(MAJOR + ', input'),
    context: contextOf(element, names),
    value: valueOf(element, kind),
    options: kind === 'choice' ? optionsOf(element).map(optionName) : [],
  };
}

export function readControls() {
  const root = topDialog() ?? document.body;
  return [...root.querySelectorAll(INTERACTIVE)]
    .filter(element => element.getAttribute('role') !== 'option' && !element.closest('.voice-layer') && visible(element))
    .map((element, index) => describe(element, index + 1))
    .filter(control => control.names.length);
}

export const current = control => readControls().find(item => item.element === control.element) ?? control;

export const isUsable = control => control.element.isConnected && !control.element.disabled && visible(control.element);
export const isInView = ({ element }) => {
  const { top, bottom, left, right, width } = element.getBoundingClientRect();
  return width > 0 && bottom > 0 && right > 0 && top < window.innerHeight && left < window.innerWidth;
};

const isEmpty = ({ element, kind, value }) => (
  kind === 'choice' ? !optionsOf(element).some(option => option.getAttribute('aria-selected') === 'true') : kind === 'text' && !value.trim()
);

export function missingField(control) {
  const form = control.element.closest('form');
  return form ? readControls().find(item => form.contains(item.element) && isEmpty(item) && !/optional/i.test(item.names[0]))?.names[0] : undefined;
}

export const titleOfScreen = () => wordsOf(topDialog()?.querySelector('h2')) || wordsOf(document.querySelector('h1'));

export function write(control, text) {
  const { element } = control;
  const owner = element.tagName === 'TEXTAREA' ? HTMLTextAreaElement : HTMLInputElement;
  const value = element.maxLength > 0 ? text.slice(0, element.maxLength) : text;
  Object.getOwnPropertyDescriptor(owner.prototype, 'value').set.call(element, value);
  element.dispatchEvent(new Event('input', { bubbles: true }));
  element.scrollIntoView({ block: 'nearest' });
}

export function choose(control, wanted) {
  const name = wanted.trim().toLowerCase();
  const options = optionsOf(control.element);
  const option = options.find(item => optionName(item).toLowerCase() === name) ?? options.find(item => optionName(item).toLowerCase().startsWith(name));
  if (!option || option.disabled) return false;
  option.click();
  return true;
}

export function press(control) {
  control.element.scrollIntoView({ block: 'nearest' });
  control.element.click();
}

export function detailsFor(control) {
  if (control.element.matches('.btn-danger')) return [];
  const form = control.element.closest('form') ?? control.element.closest('dialog');
  if (!form) return control.context ? [{ value: control.context }] : [];
  const subject = [...form.querySelectorAll('p.modal-ref')].map(element => ({ value: wordsOf(element) }));
  const fields = [...form.querySelectorAll('input, textarea, [role="combobox"]')].filter(visible).flatMap(element => {
    const kind = kindOf(element);
    const [name] = namesOf(element);
    if (kind === 'button') return element.checked && name ? [{ value: name }] : [];
    const value = tidy(valueOf(element, kind));
    return value && name ? [{ name, value }] : [];
  });
  return [...subject, ...fields].slice(0, MAX_DETAILS).map(item => ({ ...item, value: item.value.slice(0, MAX_CONTEXT) }));
}

export async function until(check, limit = 6000) {
  const end = Date.now() + limit;
  while (Date.now() < end) {
    const found = check();
    if (found) return found;
    await new Promise(resolve => { setTimeout(resolve, STEP_MS); });
  }
  return null;
}

const SCROLLS = { down: 0.8, up: -0.8, top: -Infinity, bottom: Infinity };

export function scroll(to) {
  const area = topDialog()?.querySelector('.modal-body') ?? document.scrollingElement;
  const distance = SCROLLS[to] * area.clientHeight;
  area.scrollTo({ top: Math.min(area.scrollHeight, Math.max(0, area.scrollTop + distance)), behavior: 'smooth' });
}

export function spotlight(selector) {
  return until(() => document.querySelector(selector)).then(element => {
    element?.scrollIntoView({ block: 'center', behavior: 'smooth' });
    element?.animate([{ boxShadow: '0 0 0 3px var(--yellow)' }, { boxShadow: '0 0 0 3px transparent' }], { duration: 2400, easing: 'ease-in' });
    return Boolean(element);
  });
}

const READING = '[data-voice-result][aria-busy="true"], .ledger-ai[aria-busy="true"]';

export async function evidenceResult() {
  const result = await until(() => document.querySelector('[data-voice-result]'));
  if (!result) return wordsOf(document.querySelector('.next-text'));
  await until(() => !document.querySelector(READING), 45000);
  return wordsOf(document.querySelector('[data-voice-result]'));
}

export const noticeText = () => wordsOf(document.querySelector('.callout-ok .callout-body'));
export const problemText = () => wordsOf(topDialog()?.querySelector('[role="alert"]'));
