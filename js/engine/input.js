export function createInputHandler(canvas, callbacks) {
  const pointers = new Map();
  let lastPinchDist = 0;
  let lastPanCenter = null;

  function getGridCoords(clientX, clientY) {
    const rect = canvas.getBoundingClientRect();
    const view = callbacks.getViewTransform();
    const px = (clientX - rect.left - view.offsetX) / view.scale;
    const py = (clientY - rect.top - view.offsetY) / view.scale;
    return {
      tx: Math.floor(px / view.tileSize),
      ty: Math.floor(py / view.tileSize),
      fx: px / view.tileSize,
      fy: py / view.tileSize,
    };
  }

  canvas.addEventListener('pointerdown', (e) => {
    canvas.setPointerCapture(e.pointerId);
    pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    callbacks.onFirstGesture?.();

    if (pointers.size === 1) {
      const pos = getGridCoords(e.clientX, e.clientY);
      callbacks.onTap?.(pos, e.pointerType === 'touch');
    } else if (pointers.size === 2) {
      const pts = [...pointers.values()];
      lastPinchDist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
      lastPanCenter = { x: (pts[0].x + pts[1].x) / 2, y: (pts[0].y + pts[1].y) / 2 };
    }
  });

  canvas.addEventListener('pointermove', (e) => {
    if (!pointers.has(e.pointerId)) return;
    pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });

    if (pointers.size === 1) {
      const pos = getGridCoords(e.clientX, e.clientY);
      callbacks.onHover?.(pos, e.pointerType === 'touch');
    } else if (pointers.size === 2) {
      const pts = [...pointers.values()];
      const dist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
      const center = { x: (pts[0].x + pts[1].x) / 2, y: (pts[0].y + pts[1].y) / 2 };
      if (lastPanCenter) {
        callbacks.onPanZoom?.({
          dx: center.x - lastPanCenter.x,
          dy: center.y - lastPanCenter.y,
          zoomRatio: lastPinchDist > 0 ? dist / lastPinchDist : 1,
        });
      }
      lastPinchDist = dist;
      lastPanCenter = center;
    }
  });

  function releasePointer(e) {
    pointers.delete(e.pointerId);
    if (pointers.size < 2) {
      lastPinchDist = 0;
      lastPanCenter = null;
    }
  }

  canvas.addEventListener('pointerup', releasePointer);
  canvas.addEventListener('pointercancel', releasePointer);
}