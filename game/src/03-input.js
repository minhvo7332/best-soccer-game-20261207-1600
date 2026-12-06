// 03-input.js — keyboard + mouse. Tracks held keys, edge presses, and the
// last click point on the pitch (for click-to-shoot aiming).
export class Input {
  constructor(canvas) {
    this.keys = new Set();
    this.pressed = new Set(); // edge-triggered, consumed by update()
    this.clickPoint = null; // {x, z} on the pitch, or null
    this.mouse = { x: 0, y: 0 };
    this.enabled = true;
    window.addEventListener('keydown', (e) => {
      if (!this.enabled) return;
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].includes(e.key)) e.preventDefault();
      if (!e.repeat) this.pressed.add(e.key.length === 1 ? e.key.toLowerCase() : e.key);
      this.keys.add(e.key.length === 1 ? e.key.toLowerCase() : e.key);
    });
    window.addEventListener('keyup', (e) => {
      this.keys.delete(e.key.length === 1 ? e.key.toLowerCase() : e.key);
    });
    canvas.addEventListener('pointerdown', (e) => {
      this.mouse.x = e.clientX; this.mouse.y = e.clientY;
      this.clickPoint = { clientX: e.clientX, clientY: e.clientY };
    });
    window.addEventListener('blur', () => this.keys.clear());
  }

  axis() {
    let x = 0, z = 0;
    if (this.keys.has('a') || this.keys.has('ArrowLeft')) x -= 1;
    if (this.keys.has('d') || this.keys.has('ArrowRight')) x += 1;
    if (this.keys.has('w') || this.keys.has('ArrowUp')) z -= 1;
    if (this.keys.has('s') || this.keys.has('ArrowDown')) z += 1;
    const len = Math.hypot(x, z);
    return len > 0 ? { x: x / len, z: z / len } : { x: 0, z: 0 };
  }

  get sprint() { return this.keys.has('Shift'); }
  wasPressed(key) { return this.pressed.has(key); }
  consumeClick() { const c = this.clickPoint; this.clickPoint = null; return c; }
  endFrame() { this.pressed.clear(); }
}
