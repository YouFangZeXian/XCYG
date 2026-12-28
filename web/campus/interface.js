const icons = {
  prev: 'M15 5l-7 7 7 7',
  next: 'M9 5l7 7-7 7',
  close: 'M6 6l12 12M6 18 18 6',
  back: 'M15 6l-6 6 6 6',
  more: 'M5 12h.01M12 12h.01M19 12h.01',
  pure: 'M3 9V4h5M16 4h5v5M3 15v5h5M21 15v5h-5',
  options: 'M3 7h5m4 0h9M3 17h10m4 0h4M12 7a2 2 0 1 1-4 0 2 2 0 1 1 4 0M17 17a2 2 0 1 1-4 0 2 2 0 1 1 4 0',
  people: 'M3 21v-3a5 5 0 0 1 5-5h3a5 5 0 0 1 5 5v3M13 6a3.5 3.5 0 1 1-7 0 3.5 3.5 0 1 1 7 0M16 4q4 2 0 5M17 13q4 1 4 6',
  walk: 'M15 4a2 2 0 1 1-4 0 2 2 0 1 1 4 0M5 12l4-4 4 1 3 4 4 1M12 9l-2 6 5 2 1 5M10 15l-2 4-4 2',
  fly: 'M3 13l18-10-7 18-3-7zM11 14L21 3',
  map: 'M3 5l6-2 6 3 6-2v15l-6 2-6-3-6 2zM9 3v15m6-12v15',
  pen: 'M12 20h9M16 4a3 3 0 0 1 4 4L8 20l-5 1 1-5zM14 6l4 4',
  eye: 'M2 12Q12-4 22 12 12 28 2 12M15 12a3 3 0 1 0-6 0 3 3 0 1 0 6 0',
  home: 'M3 10l9-8 9 8v10h-6v-6H9v6H3z',
  help: 'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M9 9a3 3 0 1 1 4 3l-1 1v1m0 3v.1',
  up: 'M12 19V5m-6 6 6-6 6 6',
  down: 'M6 7l6 6 6-6M6 13l6 6 6-6',
  plus: 'M5 12h14M12 5v14',
  minus: 'M5 12h14',
  lock: 'M7 11V7a5 5 0 0 1 10 0v4M5 11h14v10H5z',
};
export function label(el, s) {
  if (!el) return;
  const path = icons[el.dataset.i] || '';
  el.innerHTML = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${path}"/></svg>`;
  if (s) {
    const span = document.createElement('span');
    span.textContent = s;
    el.append(span);
  }
}
for (const el of document.querySelectorAll('[data-i]')) label(el, el.textContent.trim());
