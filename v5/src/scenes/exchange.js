// Swapping codes. A page element, not a drawing, because the player must be
// able to select, copy and paste text.
import { pack, unpack } from '../life/exchange.js';
import { msg } from '../text/message.js';

const make = (tag, props = {}, ...children) => { const e = Object.assign(document.createElement(tag), props); e.append(...children); return e; };

// Resolves to the other player's tree, or null.
export function exchange(game, state) {
  const words = (key) => game.brush.words(msg(key));
  return new Promise((done) => {
    const mine = make('textarea', { value: pack(state), readOnly: true, rows: 3, id: 'mine', spellcheck: false }), theirs = make('textarea', { rows: 3, id: 'theirs', spellcheck: false, autocapitalize: 'off' });
    const copy = make('button', { type: 'button', textContent: words('versus.copy') }), go = make('button', { type: 'button', className: 'main', textContent: words('versus.go') }), back = make('button', { type: 'button', textContent: words('ui.back') });
    const note = make('p', { role: 'alert' });
    const box = make('div', { id: 'exchange' }, make('div', {}, make('label', { htmlFor: 'mine', textContent: words('versus.yours') }), mine, copy, make('label', { htmlFor: 'theirs', textContent: words('versus.theirs') }), theirs, note, make('div', { className: 'row' }, back, go)));
    const close = (value) => { box.remove(); done(value); };
    copy.onclick = async () => {
      mine.select();
      let good = false;
      try { await navigator.clipboard.writeText(mine.value); good = true; } catch { good = document.execCommand('copy'); }
      if (good) copy.textContent = words('versus.copied'); // otherwise it stays selected, to copy by hand
    };
    go.onclick = () => { const other = unpack(theirs.value); if (other) close(other); else note.textContent = words('versus.bad'); };
    back.onclick = () => close(null);
    // Typing here must not move anyone in the game.
    for (const kind of ['keydown', 'keyup']) box.addEventListener(kind, (e) => { e.stopPropagation(); if (kind === 'keydown' && e.key === 'Escape') close(null); });
    document.body.append(box);
    theirs.focus();
  });
}
