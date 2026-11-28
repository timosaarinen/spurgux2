const WIDTH = 80;
const HEIGHT = 24;

/** A replaceable character-cell renderer: exactly 80 × 24, plus the status row. */
export class Terminal {
  private readonly rows: HTMLDivElement[] = [];
  private readonly cache: number[][] = [];

  constructor(private readonly element: HTMLElement) {
    const fragment = document.createDocumentFragment();
    for (let y = 0; y < HEIGHT; y++) {
      const row = document.createElement('div');
      row.className = 'terminal-row';
      row.setAttribute('aria-hidden', 'true');
      fragment.append(row);
      this.rows.push(row);
      this.cache.push([]);
    }
    element.append(fragment);
    const resize = new ResizeObserver(([entry]) => {
      // The grid stays fixed; only the physical size of each character changes.
      const size = Math.min(22, entry.contentRect.width / (WIDTH * 0.6001));
      element.style.setProperty('--terminal-size', `${size}px`);
    });
    resize.observe(element);
  }

  draw(frame: Uint32Array): void {
    for (let y = 0; y < HEIGHT; y++) {
      const previous = this.cache[y];
      const offset = y * WIDTH;
      let changed = previous.length !== WIDTH;
      for (let x = 0; x < WIDTH && !changed; x++) changed = previous[x] !== frame[offset + x];
      if (!changed) continue;
      const fragment = document.createDocumentFragment();
      let run = '';
      let color = -1;
      const flush = () => {
        if (!run) return;
        const span = document.createElement('span');
        span.className = `fg-${color & 15} bg-${(color >>> 8) & 15}`;
        span.textContent = run;
        fragment.append(span);
      };
      for (let x = 0; x < WIDTH; x++) {
        const tile = frame[offset + x];
        const nextColor = (tile >>> 8) & 0xffff;
        if (nextColor !== color) { flush(); run = ''; color = nextColor; }
        const glyph = tile & 255;
        run += String.fromCharCode(glyph >= 32 && glyph < 127 ? glyph : 32);
        previous[x] = tile;
      }
      flush();
      this.rows[y].replaceChildren(fragment);
    }
  }
}
