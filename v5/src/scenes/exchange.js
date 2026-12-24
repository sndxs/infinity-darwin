// Swapping codes. A page element, not a drawing, because the player must be
// able to select, copy and paste text.
import { msg } from '../text/message.js';

const make = (tag, props = {}, ...children) => { const e = Object.assign(document.createElement(tag), props); e.append(...children); return e; };

// Shows `mine`, a code to copy, and takes another one, which `read` turns into
// something or null. Either half can be left out. Resolves to what was read.
export function exchange(game, { mine: code = null, read = null, keys }) {
  const words = (key) => game.brush.words(msg(key));
  return new Promise((done) => {
    const mine = make('textarea', { value: code ?? '', readOnly: true, rows: 3, id: 'mine', spellcheck: false }), theirs = make('textarea', { rows: 3, id: 'theirs', spellcheck: false, autocapitalize: 'off' });
    const copy = make('button', { type: 'button', textContent: words('versus.copy') }), go = make('button', { type: 'button', className: 'main', textContent: words(keys.go) }), back = make('button', { type: 'button', textContent: words('ui.back') });
    const note = make('p', { role: 'alert' });
    const box = make('div', { id: 'exchange' }, make('div', {}, ...(code ? [make('label', { htmlFor: 'mine', textContent: words(keys.mine) }), mine, copy] : []), ...(read ? [make('label', { htmlFor: 'theirs', textContent: words(keys.theirs) }), theirs, note] : []), make('div', { className: 'row' }, ...(read ? [back] : []), go)));
    const close = (value) => { box.remove(); done(value); };
    copy.onclick = async () => {
      mine.select();
      let good = false;
      try { await navigator.clipboard.writeText(mine.value); good = true; } catch { good = document.execCommand('copy'); }
      if (good) copy.textContent = words('versus.copied'); // otherwise it stays selected, to copy by hand
    };
    go.onclick = () => { if (!read) { close(null); return; } const other = read(theirs.value); if (other) close(other); else note.textContent = words('versus.bad'); };
    back.onclick = () => close(null);
    // Typing here must not move anyone in the game.
    for (const kind of ['keydown', 'keyup']) box.addEventListener(kind, (e) => { e.stopPropagation(); if (kind === 'keydown' && e.key === 'Escape') close(null); });
    document.body.append(box);
    (read ? theirs : copy).focus();
  });
}
export const TREE_KEYS = { mine: 'versus.yours', theirs: 'versus.theirs', go: 'versus.go' };
