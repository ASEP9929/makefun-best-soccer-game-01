// input.js — keyboard and mouse state for the whole game, in one small object.
export class Input {
  constructor(canvas) {
    this.keys = new Set();
    // Keys pressed since the last read, latched on keydown so a quick tap between
    // frames is never lost. pressed() consumes the latch.
    this._justPressed = new Set();
    this.mouse = { x: 0, y: 0, down: false };
    // A click is consumed once by whoever reads it, so one click never fires twice.
    this.clickQueue = [];
    this.canvas = canvas;

    window.addEventListener('keydown', (e) => {
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].includes(e.key)) {
        e.preventDefault();
      }
      const key = e.key.toLowerCase();
      if (!this.keys.has(key)) this._justPressed.add(key);
      this.keys.add(key);
    });
    window.addEventListener('keyup', (e) => this.keys.delete(e.key.toLowerCase()));
    window.addEventListener('blur', () => this.keys.clear());

    canvas.addEventListener('mousemove', (e) => {
      const r = canvas.getBoundingClientRect();
      this.mouse.x = ((e.clientX - r.left) / r.width) * canvas.width;
      this.mouse.y = ((e.clientY - r.top) / r.height) * canvas.height;
    });
    canvas.addEventListener('mousedown', (e) => {
      this.mouse.down = true;
      const r = canvas.getBoundingClientRect();
      const x = ((e.clientX - r.left) / r.width) * canvas.width;
      const y = ((e.clientY - r.top) / r.height) * canvas.height;
      this.clickQueue.push({ x, y, button: e.button });
    });
    window.addEventListener('mouseup', () => {
      this.mouse.down = false;
    });
    canvas.addEventListener('contextmenu', (e) => e.preventDefault());
  }

  down(...names) {
    return names.some((n) => this.keys.has(n));
  }

  /** True only on the frame the key was first pressed down; consumes the latch. */
  pressed(name) {
    if (!this._justPressed.has(name)) return false;
    this._justPressed.delete(name);
    return true;
  }

  /** Drop any latched presses (used when a match starts, so a stale tap can't fire). */
  clearPressed() {
    this._justPressed.clear();
  }

  /** Call once per frame; kept for symmetry with pressed(). */
  endFrame() {}

  /** The oldest unhandled click, or null. */
  takeClick() {
    return this.clickQueue.shift() ?? null;
  }

  /** Move direction from WASD or arrow keys, normalized. */
  moveVector() {
    let x = 0;
    let y = 0;
    if (this.down('a', 'arrowleft')) x -= 1;
    if (this.down('d', 'arrowright')) x += 1;
    if (this.down('w', 'arrowup')) y -= 1;
    if (this.down('s', 'arrowdown')) y += 1;
    if (x === 0 && y === 0) return { x: 0, y: 0 };
    const len = Math.hypot(x, y);
    return { x: x / len, y: y / len };
  }
}
