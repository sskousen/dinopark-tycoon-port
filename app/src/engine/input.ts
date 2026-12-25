/** Mouse, touch and pen through Pointer Events, plus the keyboard, in 320x200 game coordinates. */
export class Input {
  x = 160; y = 100; down = false; touch = false; right = false; wheel = 0; /** horizontal drag since last frame (touch) */ drag = 0;
  /** press and release edges not yet consumed */
  edges: { down: boolean; x: number; y: number; t: number }[] = []; keys: string[] = []; onGesture = () => {};
  private startX = 0; private startScreenX = 0; panning = false; private id = -1;
  constructor(public el: HTMLElement) {
    const at = (e: PointerEvent) => { const r = el.getBoundingClientRect(); this.x = Math.max(0, Math.min(319, Math.floor((e.clientX - r.left) / r.width * 320))); this.y = Math.max(0, Math.min(199, Math.floor((e.clientY - r.top) / r.height * 200))); };
    el.addEventListener('pointerdown', e => {
      this.onGesture(); if (this.id !== -1 && e.pointerId !== this.id) { this.right = true; return; } e.preventDefault(); at(e); this.id = e.pointerId; this.touch = e.pointerType === 'touch';
      try { el.setPointerCapture(e.pointerId); } catch {}
      if (e.button === 2) { this.right = true; return; } this.down = true; this.panning = false; this.startX = this.startScreenX = this.x; this.edges.push({ down: true, x: this.x, y: this.y, t: e.timeStamp });
    });
    el.addEventListener('pointermove', e => { if (this.id !== -1 && e.pointerId !== this.id) return; at(e); if (this.down && this.touch) { if (!this.panning && Math.abs(this.x - this.startScreenX) > 9) this.panning = true; if (this.panning) { this.drag += this.startX - this.x; this.startX = this.x; } } });
    const up = (e: PointerEvent) => { if (e.button === 2 || this.id !== -1 && e.pointerId !== this.id) { this.right = false; if (e.pointerId !== this.id) return; } this.id = -1; this.right = false; if (!this.down) return; at(e); this.down = false; this.edges.push({ down: false, x: this.x, y: this.y, t: e.timeStamp }); };
    el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up);
    el.addEventListener('contextmenu', e => e.preventDefault());
    el.addEventListener('wheel', e => { e.preventDefault(); this.wheel += Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY; }, { passive: false });
    addEventListener('keydown', e => {
      if (e.ctrlKey && e.key.toLowerCase() !== 's' || e.altKey || e.metaKey || (e.target as HTMLElement)?.closest?.('input,textarea,dialog,.panel')) return;
      this.onGesture(); if (['F1', 'Tab', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' ', '/', 'Escape', 'Backspace'].includes(e.key) || e.ctrlKey) e.preventDefault();
      this.keys.push(e.ctrlKey ? 'C-' + e.key.toLowerCase() : e.key); if (this.keys.length > 20) this.keys.shift();
    });
    addEventListener('blur', () => this.release());
  }
  release() { this.down = this.right = false; this.id = -1; this.edges.length = 0; this.drag = this.wheel = 0; }
  key() { return this.keys.shift() ?? ''; }
}
