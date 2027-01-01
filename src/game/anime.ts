// The anime cutscenes: short films made ahead of time by tools/anime, laid over the whole game. They only load shortly before they are needed.
export const FILMS = {
  c1_fall: { name: 'The way down', url: new URL('../anime/c1_fall.mp4', import.meta.url).href },
  c1_nishoto: { name: 'No more warm-up', url: new URL('../anime/c1_nishoto.mp4', import.meta.url).href },
  c1_boss: { name: 'The Station Master wakes', url: new URL('../anime/c1_boss.mp4', import.meta.url).href },
  flash_n1: { name: 'As Nishoto tells it', url: new URL('../anime/flash_n1.mp4', import.meta.url).href },
  flash_n2: { name: 'And then he cheated', url: new URL('../anime/flash_n2.mp4', import.meta.url).href },
  flash_k1: { name: 'As Kaouma tells it', url: new URL('../anime/flash_k1.mp4', import.meta.url).href },
  flash_k2: { name: 'How it ended', url: new URL('../anime/flash_k2.mp4', import.meta.url).href },
  c2_agario: { name: 'The Tempest Blade', url: new URL('../anime/c2_agario.mp4', import.meta.url).href },
  c2_bride: { name: 'The Bridge Bride', url: new URL('../anime/c2_bride.mp4', import.meta.url).href },
  c3_kanor: { name: 'A handful of wheat', url: new URL('../anime/c3_kanor.mp4', import.meta.url).href },
  c4_snatch: { name: 'Light fingers', url: new URL('../anime/c4_snatch.mp4', import.meta.url).href },
  c3_boss: { name: 'Lord Butamaro', url: new URL('../anime/c3_boss.mp4', import.meta.url).href },
};
export type FilmId = keyof typeof FILMS;
/** a slow line must never hold the story up: after this many seconds without a picture it goes on without the film */ const PATIENCE = 6;
export class Reel {
  /** how loud, from the settings */ loud = 1; private box = document.createElement('div'); private skip = document.createElement('button'); private v: HTMLVideoElement | null = null; private ready = new Map<FilmId, HTMLVideoElement>(); private done: (() => void) | null = null; private timer = 0; private shown = 0;
  constructor(game: HTMLElement, /** the game's own sound stops for the film, and comes back */ private still: (on: boolean) => void) {
    this.box.className = 'reel'; this.box.hidden = true; this.skip.className = 'skip'; this.skip.textContent = 'Skip'; this.skip.addEventListener('click', e => { e.stopPropagation(); this.end(); }); this.box.addEventListener('pointerdown', e => { e.stopPropagation(); this.nudge(); }); this.box.append(this.skip); game.append(this.box);
    document.addEventListener('visibilitychange', () => { if (this.v) { if (document.hidden) this.v.pause(); else { this.still(true); void this.v.play().catch(() => this.end()); } } });
  }
  get on() { return !!this.v; }
  /** fetch it now, so that it starts at once later */
  soon(id: FilmId) { if (this.ready.has(id)) return this.ready.get(id)!; const v = document.createElement('video'); v.src = FILMS[id].url; v.preload = 'auto'; v.playsInline = true; v.setAttribute('playsinline', ''); v.disablePictureInPicture = true; this.ready.set(id, v); if (this.ready.size > 3) for (const [k, o] of this.ready) if (o !== v && o !== this.v) { o.removeAttribute('src'); o.load(); this.ready.delete(k); break; } return v; }
  play(id: FilmId, done: () => void) {
    this.stop(); const v = this.soon(id); this.v = v; this.done = done; v.currentTime = 0; v.muted = !this.loud; v.volume = this.loud; v.onended = v.onerror = () => { if (this.v === v) this.end(); }; this.box.prepend(v); this.box.hidden = false; this.skip.classList.remove('bold'); this.still(true); if (v.error) { this.end(); return; }
    this.timer = window.setTimeout(() => { if (this.v === v && v.readyState < 3 && v.currentTime === 0) this.end(); }, PATIENCE * 1000);
    v.play().catch(() => { if (this.v !== v) return; /* no sound allowed yet: better silent than not at all */ v.muted = true; v.play().catch(() => { if (this.v === v) this.end(); }); });
  }
  /** a tap by accident only points at the button. A second one skips */
  nudge() { if (!this.v) return; const now = performance.now(); if (now - this.shown < 2500 && now - this.shown > 150) this.end(); else { this.shown = now; this.skip.classList.add('bold'); } }
  end() { const d = this.done; this.stop(); d?.(); }
  stop() { clearTimeout(this.timer); const v = this.v; this.v = this.done = null; this.shown = 0; if (!v) return; v.onended = v.onerror = null; v.pause(); v.remove(); this.box.hidden = true; this.still(false); }
}
