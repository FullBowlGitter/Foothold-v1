/**
 * Return a required DOM element and assert its concrete type when supplied.
 * @template {HTMLElement} [T=HTMLElement]
 * @param {string} id
 * @param {{ prototype: T }} [elementType]
 * @returns {T}
 */
export function getRequiredElement(id, elementType) {
  const element = document.getElementById(id);
  if (!element) throw new Error(`Required DOM element #${id} was not found.`);
  if (elementType && !(element instanceof /** @type {Function} */ (elementType))) {
    throw new TypeError(`DOM element #${id} has an unexpected type.`);
  }
  return /** @type {T} */ (element);
}

/** @param {HTMLCanvasElement} canvas */
export function getRequiredContext(canvas) {
  const context = canvas.getContext('2d');
  if (!context) throw new Error('A 2D canvas context is required.');
  return context;
}
