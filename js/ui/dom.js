// Small DOM escaping/building helpers for content and persisted save strings.

export function escapeHtml(value) {
  return String(value ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

export function el(tag, attrs = {}, ...children) {
  const node = document.createElement(tag);
  for (const [key, value] of Object.entries(attrs)) {
    if (key === 'className') node.className = String(value);
    else if (key === 'dataset' && value && typeof value === 'object') {
      for (const [dataKey, dataValue] of Object.entries(value)) node.dataset[dataKey] = String(dataValue);
    } else if (key.startsWith('aria')) {
      node.setAttribute(key.replace(/([A-Z])/g, '-$1').toLowerCase(), String(value));
    } else if (value !== false && value !== null && value !== undefined) node.setAttribute(key, String(value));
  }
  for (const child of children) {
    if (child === null || child === undefined) continue;
    node.append(child instanceof Node ? child : document.createTextNode(String(child)));
  }
  return node;
}

export function formatStars(value) {
  const stars = Math.max(0, Math.min(3, Math.floor(Number(value) || 0)));
  return '★'.repeat(stars) + '☆'.repeat(3 - stars);
}
