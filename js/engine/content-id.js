const RESERVED_KEYS = new Set(['constructor', 'prototype', '__proto__']);

export function isSafeContentId(value) {
  return typeof value === 'string'
    && /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(value)
    && !RESERVED_KEYS.has(value);
}
