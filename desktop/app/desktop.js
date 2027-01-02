// Runs before the game. Makes the game's own "Full screen" setting work on the app's window (so Esc stays the menu key), and adds "Quit game" to the title.
(() => {
  const d = window.desktop; if (!d) return; const R = document.documentElement;
  Object.defineProperty(document, 'fullscreenEnabled', { get: () => true }); Object.defineProperty(document, 'fullscreenElement', { get: () => d.full() ? R : null });
  R.requestFullscreen = async () => { d.setFull(true); }; document.exitFullscreen = async () => { d.setFull(false); };
  d.onFull(() => document.dispatchEvent(new Event('fullscreenchange')));
  const add = () => {
    const u = document.querySelector('#title .page.ti .ls'); if (!u || u.querySelector('.quit')) return;
    const b = document.createElement('button'), s = document.createElement('span'); b.type = 'button'; b.className = 'quit'; s.textContent = 'Quit game'; b.append(s); b.addEventListener('click', () => d.quit()); u.append(b);
    const mark = e => { const t = e.target.closest?.('button'); if (t && !t.disabled) for (const o of u.children) o.classList.toggle('on', o === t); }; u.addEventListener('pointerover', mark); u.addEventListener('focusin', mark);
  };
  addEventListener('DOMContentLoaded', () => { new MutationObserver(add).observe(document.querySelector('#title'), { childList: true, subtree: true }); add(); });
})();
