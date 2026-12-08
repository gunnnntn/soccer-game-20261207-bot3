// controls.js — keyboard and mouse state for Derby Nusantara.
// One job: read the player's hands and report intent. No game rules here.

export class Controls {
  constructor(canvas) {
    this.canvas = canvas;
    this.keys = new Set();
    this.pressed = new Set();
    this.mouse = { x: 0, y: 0, inside: false };
    this.clicked = null;
    this.spaceDownAt = 0;
    this.spaceHeldSeconds = 0;
    this.muted = false;
    this.restartPressed = false;
    this._bind();
  }

  _bind() {
    window.addEventListener('keydown', (event) => {
      if (event.repeat) return;
      this.keys.add(event.code);
      this.pressed.add(event.code);
      if (event.code === 'Space') {
        this.spaceDownAt = performance.now();
        event.preventDefault();
      }
      if (event.code === 'KeyR') this.restartPressed = true;
      if (event.code === 'KeyM') this.muted = !this.muted;
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(event.code)) {
        event.preventDefault();
      }
    });
    window.addEventListener('keyup', (event) => {
      this.keys.delete(event.code);
      if (event.code === 'Space') this.spaceHeldSeconds = 0;
    });
    window.addEventListener('blur', () => {
      this.keys.clear();
      this.pressed.clear();
      this.spaceHeldSeconds = 0;
    });
    this.canvas.addEventListener('mousemove', (event) => {
      const rect = this.canvas.getBoundingClientRect();
      this.mouse.x = ((event.clientX - rect.left) / rect.width) * this.canvas.width;
      this.mouse.y = ((event.clientY - rect.top) / rect.height) * this.canvas.height;
      this.mouse.inside = true;
    });
    this.canvas.addEventListener('mouseleave', () => {
      this.mouse.inside = false;
    });
    this.canvas.addEventListener('mousedown', (event) => {
      const rect = this.canvas.getBoundingClientRect();
      this.clicked = {
        x: ((event.clientX - rect.left) / rect.width) * this.canvas.width,
        y: ((event.clientY - rect.top) / rect.height) * this.canvas.height,
        button: event.button,
      };
    });
  }

  /** Movement intent as a unit vector (or {x:0,y:0} when idle). */
  moveVector() {
    let x = 0;
    let y = 0;
    if (this.keys.has('KeyA') || this.keys.has('ArrowLeft')) x -= 1;
    if (this.keys.has('KeyD') || this.keys.has('ArrowRight')) x += 1;
    if (this.keys.has('KeyW') || this.keys.has('ArrowUp')) y -= 1;
    if (this.keys.has('KeyS') || this.keys.has('ArrowDown')) y += 1;
    if (x === 0 && y === 0) return { x: 0, y: 0 };
    const len = Math.hypot(x, y);
    return { x: x / len, y: y / len };
  }

  get sprinting() {
    return this.keys.has('ShiftLeft') || this.keys.has('ShiftRight');
  }

  get chargingShot() {
    return this.keys.has('Space');
  }

  /** 0..1 shot power while Space is held; resets on release. */
  chargePower(nowMs) {
    if (!this.keys.has('Space')) return 0;
    const held = (nowMs - this.spaceDownAt) / 1000;
    return Math.min(1, held / 0.9);
  }

  takeClick() {
    const click = this.clicked;
    this.clicked = null;
    return click;
  }

  /** True once when the key was pressed since the last check (menu shortcuts). */
  takeKey(code) {
    if (!this.pressed.has(code)) return false;
    this.pressed.delete(code);
    return true;
  }

  takeRestart() {
    const pressed = this.restartPressed;
    this.restartPressed = false;
    return pressed;
  }
}
