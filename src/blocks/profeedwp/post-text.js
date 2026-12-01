export function truncatePostText(text, limit, type, compactCards) {
  const cleanText = String(text).trim();
  if (type !== 'words') {
    if (cleanText.length <= limit) return cleanText;
    return cleanText.substring(0, limit).replace(/[\uD800-\uDBFF]$/, '\uFFFD') + '...';
  }

  if (compactCards) {
    let count = 0;
    for (const word of cleanText.matchAll(/\S+/gu)) {
      if (++count > limit) return cleanText.slice(0, word.index).trimEnd() + '...';
    }
    return cleanText;
  }

  const words = cleanText.split(' ');
  return words.length > limit ? words.slice(0, limit).join(' ') + '...' : cleanText;
}
