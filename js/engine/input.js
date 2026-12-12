// js/engine/input.js
// Unified Pointer Events input (touch, Apple Pencil, trackpad, mouse) + keyboard shortcuts.

export class InputController {
  constructor(canvas, renderer, handlers) {
    this.canvas = canvas;
    this.renderer = renderer;
    this.handlers = handlers;

    this._pointers = new Map();
    this._longPressTimer = null;
    this._longPressFired = false;
    this._pinchDist = 0;
    this._panMid = null;
    this._keys = new Set();
    this.enabled = false;

    this._onPointerDown = this._onPointerDown.bind(this);
    this._onPointerMove = this._onPointerMove.bind(this);
    this._onPointerUp = this._onPointerUp.bind(this);
    this._onWheel = this._onWheel.bind(this);
    this._onKeyDown = this._onKeyDown.bind(this);
    this._onKeyUp = this._onKeyUp.bind(this);
    this._onBlur = this._onBlur.bind(this);
  }

  attach() {
    if (this.enabled) return;
    this.enabled = true;
    this.canvas.addEventListener('pointerdown', this._onPointerDown);
    window.addEventListener('pointermove', this._onPointerMove);
    window.addEventListener('pointerup', this._onPointerUp);
    window.addEventListener('pointercancel', this._onPointerUp);
    this.canvas.addEventListener('wheel', this._onWheel, { passive: false });
    window.addEventListener('keydown', this._onKeyDown);
    window.addEventListener('keyup', this._onKeyUp);
    window.addEventListener('blur', this._onBlur);
  }

  destroy() {
    if (!this.enabled) return;
    this.enabled = false;
    this._clearLongPress();
    this._pointers.clear();
    this._keys.clear();
    this.canvas.removeEventListener('pointerdown', this._onPointerDown);
    window.removeEventListener('pointermove', this._onPointerMove);
    window.removeEventListener('pointerup', this._onPointerUp);
    window.removeEventListener('pointercancel', this._onPointerUp);
    this.canvas.removeEventListener('wheel', this._onWheel);
    window.removeEventListener('keydown', this._onKeyDown);
    window.removeEventListener('keyup', this._onKeyUp);
    window.removeEventListener('blur', this._onBlur);
  }

  beginExternalDrag(pointerEvent) {
    if (!pointerEvent) return;
    this._pointers.set(pointerEvent.pointerId, {
      startX: pointerEvent.clientX,
      startY: pointerEvent.clientY,
      x: pointerEvent.clientX,
      y: pointerEvent.clientY,
      type: pointerEvent.pointerType || 'touch',
      moved: false,
    });
    const pos = this._getAdjustedWorld(pointerEvent, true);
    this.handlers.onPointerHover?.(pos.wx, pos.wy, pointerEvent.pointerType || 'touch');
  }

  _clearLongPress() {
    if (this._longPressTimer !== null) {
      clearTimeout(this._longPressTimer);
      this._longPressTimer = null;
    }
  }

  _getAdjustedWorld(e, applyTouchOffset = false) {
    // Offset placement ghost above finger on touch so the finger never obscures the tile.
    const yOffset = applyTouchOffset && e.pointerType === 'touch' ? -48 : 0;
    return this.renderer.screenToWorld(e.clientX, e.clientY + yOffset);
  }

  _onPointerDown(e) {
    if (!this.enabled) return;
    this.handlers.onFirstGesture?.();
    if (e.button === 2) {
      this.handlers.onCancel?.();
      return;
    }

    this.canvas.setPointerCapture?.(e.pointerId);
    this._pointers.set(e.pointerId, {
      startX: e.clientX,
      startY: e.clientY,
      x: e.clientX,
      y: e.clientY,
      type: e.pointerType,
      moved: false,
    });

    if (this._pointers.size === 2) {
      this._clearLongPress();
      const [a, b] = [...this._pointers.values()];
      this._pinchDist = Math.hypot(a.x - b.x, a.y - b.y);
      this._panMid = { x: (a.x + b.x) * 0.5, y: (a.y + b.y) * 0.5 };
      return;
    }

    this._longPressFired = false;
    const w = this._getAdjustedWorld(e, this.handlers.isPlacing?.());
    this.handlers.onPointerHover?.(w.wx, w.wy, e.pointerType);

    // Long-press inspects tile/enemy/tower on touch
    this._clearLongPress();
    this._longPressTimer = setTimeout(() => {
      const ptr = this._pointers.get(e.pointerId);
      if (ptr && !ptr.moved && this._pointers.size === 1) {
        this._longPressFired = true;
        const pos = this._getAdjustedWorld(e, false);
        this.handlers.onLongPress?.(pos.wx, pos.wy);
      }
    }, 450);
  }

  _onPointerMove(e) {
    if (!this.enabled) return;
    const ptr = this._pointers.get(e.pointerId);
    if (ptr) {
      if (Math.hypot(e.clientX - ptr.startX, e.clientY - ptr.startY) > 10) {
        ptr.moved = true;
        this._clearLongPress();
      }
      ptr.x = e.clientX;
      ptr.y = e.clientY;
    }

    // Two-finger pan & pinch zoom
    if (this._pointers.size === 2) {
      const [a, b] = [...this._pointers.values()];
      const dist = Math.hypot(a.x - b.x, a.y - b.y);
      const mid = { x: (a.x + b.x) * 0.5, y: (a.y + b.y) * 0.5 };
      if (this._panMid) {
        this.handlers.onPan?.(mid.x - this._panMid.x, mid.y - this._panMid.y);
      }
      if (this._pinchDist > 10 && dist > 10) {
        this.handlers.onZoom?.(dist / this._pinchDist);
      }
      this._pinchDist = dist;
      this._panMid = mid;
      return;
    }

    // Hover / drag preview
    const isPlacing = this.handlers.isPlacing?.();
    if (ptr || e.pointerType !== 'touch') {
      const pos = this._getAdjustedWorld(e, isPlacing && Boolean(ptr));
      this.handlers.onPointerHover?.(pos.wx, pos.wy, e.pointerType);
    }
  }

  _onPointerUp(e) {
    if (!this.enabled) return;
    this._clearLongPress();
    const ptr = this._pointers.get(e.pointerId);
    this._pointers.delete(e.pointerId);

    try {
      if (this.canvas.hasPointerCapture?.(e.pointerId)) this.canvas.releasePointerCapture(e.pointerId);
    } catch {
      // Pointer capture may already have ended after an off-canvas release.
    }

    if (this._pointers.size < 2) {
      this._pinchDist = 0;
      this._panMid = null;
    }

    if (!ptr || this._longPressFired) return;

    const isPlacing = this.handlers.isPlacing?.();
    const rect = this.canvas.getBoundingClientRect();
    const insideCanvas = e.clientX >= rect.left && e.clientX <= rect.right
      && e.clientY >= rect.top && e.clientY <= rect.bottom;
    if (!insideCanvas) return;
    const pos = this._getAdjustedWorld(e, isPlacing);
    // Tap or drag-release on canvas
    if (!ptr.moved || isPlacing) {
      this.handlers.onTap?.(pos.wx, pos.wy, e.pointerType, ptr.moved);
    }
  }

  _onWheel(e) {
    if (!this.enabled) return;
    if (!this.renderer.camera.canPan) return;
    e.preventDefault();
    const factor = e.deltaY < 0 ? 1.1 : 0.9;
    this.handlers.onZoom?.(factor);
  }

  _onKeyDown(e) {
    if (!this.enabled) return;
    if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA')) {
      return;
    }
    this.handlers.onFirstGesture?.();
    this._keys.add(e.code);

    const preventKeys = ['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'];
    if (preventKeys.includes(e.code)) {
      e.preventDefault();
    }

    if (e.key >= '1' && e.key <= '9') {
      this.handlers.onSelectPaletteIndex?.(Number(e.key) - 1);
      return;
    }

    switch (e.code) {
      case 'Space':
        this.handlers.onCallWave?.();
        break;
      case 'KeyP':
        this.handlers.onTogglePause?.();
        break;
      case 'Escape':
        this.handlers.onEscape?.();
        break;
      case 'KeyF':
        this.handlers.onCycleSpeed?.();
        break;
      case 'KeyU':
        this.handlers.onUpgradeSelected?.();
        break;
      case 'KeyS':
        this.handlers.onSellSelected?.();
        break;
      case 'KeyM':
        this.handlers.onToggleMute?.();
        break;
      case 'ArrowUp':
        this.handlers.onMoveCursor?.(0, -1);
        break;
      case 'ArrowDown':
        this.handlers.onMoveCursor?.(0, 1);
        break;
      case 'ArrowLeft':
        this.handlers.onMoveCursor?.(-1, 0);
        break;
      case 'ArrowRight':
        this.handlers.onMoveCursor?.(1, 0);
        break;
      case 'Enter':
        this.handlers.onCursorConfirm?.();
        break;
    }
  }

  _onKeyUp(e) {
    this._keys.delete(e.code);
  }

  _onBlur() {
    this._keys.clear();
    this._pointers.clear();
    this._clearLongPress();
  }
}
