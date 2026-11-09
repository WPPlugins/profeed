const fontProperties = [
  '--lf-font-size-base',
  '--lf-font-size-text-with-image',
  '--lf-font-size-text-no-image',
];

// FontSizePicker returns numbers, CSS lengths, and theme presets with CSS math.
export function getFontSizeStyles(value, slug) {
  let size = typeof value === 'number' || typeof value === 'string' ? String(value).trim() : '';
  if (/^(?:\d+(?:\.\d+)?|\.\d+)$/.test(size)) size += 'px';
  if (!/^(?:\d+(?:\.\d+)?|\.\d+)(?:px|em|rem|vw|vh|vmin|vmax|%)$/i.test(size) &&
      !/^(?:clamp|min|max|calc|var)\([a-z0-9\s.,%+*/()_-]+\)$/i.test(size)) size = '';
  if (typeof slug === 'string' && /^[a-z0-9_-]+$/i.test(slug)) {
    size = `var(--wp--preset--font-size--${slug}, ${size || '0.95rem'})`;
  }
  return size ? Object.fromEntries(fontProperties.map(property => [property, size])) : {};
}
