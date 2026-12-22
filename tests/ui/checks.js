window.checkLayout = () => {
  const problems = [];
  const rect = element => element.getBoundingClientRect();
  const describe = element => element.tagName.toLowerCase() + '.' + String(element.className.baseVal ?? element.className).split(' ').slice(0, 2).join('.') +
    ' "' + (element.textContent ?? '').trim().slice(0, 24) + '"';
  const root = document.documentElement;

  if (root.scrollWidth > root.clientWidth + 1) problems.push('page scrolls sideways by ' + (root.scrollWidth - root.clientWidth));

  const boxes = '.card,.stat,.hero,.profile,.req-card,.req-row,.queue-card,.ledger-row,.ledger-side,.work-item,.task-review,.context-item,' +
    '.starter,.msg,.modal,.assist,.topbar,.hero-progress,.btn,.tab,.lozenge,.callout,.queue-item,.chat-item,.ask-row,.history,.safety,.paging';
  for (const box of document.querySelectorAll(boxes)) {
    const outer = rect(box);
    if (!outer.width) continue;
    const escaped = [...box.querySelectorAll('*')].find(element => {
      if (element.closest('.sr, .dropdown-menu, .graph-canvas, .reveal:not(.reveal-open)')) return false;
      const inner = rect(element);
      return inner.width && inner.height && (inner.right > outer.right + 1.5 || inner.left < outer.left - 1.5);
    });
    if (escaped) problems.push(describe(escaped) + ' leaves ' + describe(box));
  }

  const page = document.querySelector('.page');
  const cards = page ? [...page.querySelectorAll('.card,.hero,.stat,.req-card,.queue-card,.profile')].map(rect).filter(box => box.width) : [];
  if (cards.length) {
    const style = getComputedStyle(page);
    const right = rect(page).right - parseFloat(style.paddingRight) - Math.max(...cards.map(box => box.right));
    const left = Math.min(...cards.map(box => box.left)) - rect(page).left - parseFloat(style.paddingLeft);
    if (Math.abs(right) > 2) problems.push('gap on the right: ' + Math.round(right));
    if (Math.abs(left) > 2) problems.push('gap on the left: ' + Math.round(left));
    if (rect(page).right < root.clientWidth - 1) problems.push('page stops before the edge');
  }

  for (const line of document.querySelectorAll('.journey, .trace-line')) {
    const stops = [...line.children].filter(stop => rect(stop).width);
    if (!stops.length) continue;
    const before = rect(stops[0].firstElementChild).left - rect(line).left;
    const after = rect(line).right - rect(stops.at(-1).firstElementChild).right;
    if (Math.abs(before - after) > 2) problems.push('step line uneven: ' + Math.round(before) + ' and ' + Math.round(after));
    const labels = stops.map(stop => rect(stop.querySelector('.step-text')));
    labels.slice(1).forEach((label, index) => {
      if (label.left < labels[index].right - 1) problems.push('step labels overlap after ' + stops[index].textContent);
    });
  }
  return [...new Set(problems)].slice(0, 6);
};

window.checkContrast = () => {
  const canvas = document.createElement('canvas').getContext('2d', { willReadFrequently: true });
  const read = color => {
    canvas.clearRect(0, 0, 1, 1);
    canvas.fillStyle = color;
    canvas.fillRect(0, 0, 1, 1);
    const [red, green, blue, alpha] = canvas.getImageData(0, 0, 1, 1).data;
    return [red, green, blue, alpha / 255];
  };
  const over = (top, bottom) => [0, 1, 2].map(index => top[index] * top[3] + bottom[index] * (1 - top[3]));
  const luminance = color => color.slice(0, 3)
    .map(value => value / 255)
    .map(value => (value <= 0.03928 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4))
    .reduce((total, value, index) => total + value * [0.2126, 0.7152, 0.0722][index], 0);

  const problems = new Set();
  for (const element of document.querySelectorAll('body *')) {
    const hasText = [...element.childNodes].some(node => node.nodeType === 3 && node.textContent.trim());
    if (!hasText || element.closest(':disabled, .sr, .reveal:not(.reveal-open), [hidden]') || !element.getBoundingClientRect().width) continue;
    const layers = [];
    for (let node = element; node; node = node.parentElement) layers.unshift(read(getComputedStyle(node).backgroundColor));
    const background = layers.reduce((bottom, top) => over(top, bottom), [255, 255, 255]);
    const [first, second] = [luminance(over(read(getComputedStyle(element).color), background)), luminance(background)];
    const ratio = (Math.max(first, second) + 0.05) / (Math.min(first, second) + 0.05);
    if (ratio < 4.5) problems.add(String(element.className) + ' "' + element.textContent.trim().slice(0, 20) + '" ' + ratio.toFixed(2));
  }
  return [...problems].slice(0, 6);
};

window.checkNames = () => [...document.querySelectorAll('button, a[href], input, textarea')]
  .filter(element => element.getBoundingClientRect().width && !element.closest('[hidden]'))
  .filter(element => !(element.getAttribute('aria-label') || element.getAttribute('aria-labelledby') || element.textContent.trim() || element.labels?.length))
  .map(element => element.outerHTML.slice(0, 90));
