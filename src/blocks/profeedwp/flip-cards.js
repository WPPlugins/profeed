// Shared by the editor preview and browser renderer. No framework or animation dependency.
export const isFlipTheme = theme => theme === 'fan' || theme === 'flip';

export const linkedInPath =
  'M22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.225 0zM7.114 20.452H3.559V9h3.555v11.452zM5.337 7.433a2.062 2.062 0 1 1 0-4.124 2.062 2.062 0 0 1 0 4.124zM20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286z';

export function safeFlipUrl(value) {
  if (typeof value !== 'string' || !/^https?:\/\/[^\s]+$/i.test(value)) return '';
  try {
    return new URL(value).hostname ? value : '';
  } catch {
    return '';
  }
}

export function getFlipImage(post) {
  const candidates = [];
  for (const item of Array.isArray(post.media_items) ? post.media_items : []) {
    if (typeof item === 'string') {
      candidates.push(item);
      continue;
    }
    if (!item || typeof item !== 'object') continue;
    candidates.push(item.image_url, item.thumbnail_url, item.thumbnail, item.preview_url);
    const video =
      item.is_video ||
      item.video_url ||
      ['type', 'media_type', 'content_type', 'mime_type', 'mime'].some(
        field => typeof item[field] === 'string' && /video/i.test(item[field]),
      );
    for (const field of ['url', 'media_url', 'src', 'original_url']) {
      if (!video || /\.(?:png|jpe?g|webp|gif|avif)(?:[?#]|$)/i.test(item[field] || '')) candidates.push(item[field]);
    }
  }
  candidates.push(post.image_url, post.thumbnail_url, post.preview_url);
  return candidates.find(url => safeFlipUrl(url) && !/\.(?:mp4|webm|mov|m4v|avi|m3u8)(?:[?#]|$)/i.test(url)) || '';
}

export function selectFlipPosts(posts, theme, count) {
  const limit = Math.max(1, Math.min(Number(count) || 6, theme === 'fan' ? 6 : 99));
  return posts.filter(post => getFlipImage(post)).slice(0, limit);
}

export function createFlipCard(post, doc = document, labels = {}) {
  const strings = {
    open: 'Read LinkedIn post',
    link: 'View on LinkedIn',
    empty: 'No post text available.',
    text: 'LinkedIn post text',
    ...labels,
  };
  const element = (tag, className, text) => {
    const node = doc.createElement(tag);
    node.className = className;
    if (text !== undefined) node.textContent = text;
    return node;
  };
  const card = element('article', 'profeedwp-feed-post-link profeedwp-flip-card');
  const inner = element('div', 'profeedwp-flip-inner');
  const front = element('div', 'profeedwp-flip-face profeedwp-flip-front');
  const image = element('img', 'profeedwp-flip-image');
  image.src = getFlipImage(post);
  image.alt = 'LinkedIn post';
  image.setAttribute('loading', 'lazy');
  image.draggable = false;
  const open = element('button', 'profeedwp-flip-open');
  open.type = 'button';
  open.setAttribute('aria-label', strings.open);
  open.setAttribute('aria-expanded', 'false');
  front.append(image, open);
  const back = element('div', 'profeedwp-flip-face profeedwp-flip-back');
  const logo = doc.createElementNS('http://www.w3.org/2000/svg', 'svg');
  logo.setAttribute('class', 'profeedwp-feed-linkedin-logo');
  logo.setAttribute('viewBox', '0 0 24 24');
  logo.setAttribute('aria-label', 'LinkedIn');
  logo.setAttribute('role', 'img');
  logo.setAttribute('focusable', 'false');
  const path = doc.createElementNS('http://www.w3.org/2000/svg', 'path');
  path.setAttribute('fill', 'currentColor');
  path.setAttribute('d', linkedInPath);
  logo.append(path);
  const text = element('div', 'profeedwp-flip-text', String(post.text || '').trim() || strings.empty);
  text.tabIndex = 0;
  text.setAttribute('role', 'region');
  text.setAttribute('aria-label', strings.text);
  const header = element('div', 'profeedwp-flip-header');
  header.append(logo);
  const url = safeFlipUrl(post.post_url);
  if (url) {
    const link = element('a', 'profeedwp-flip-link');
    link.href = url;
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
    link.setAttribute('aria-label', strings.link);
    link.title = strings.link;
    const icon = doc.createElementNS('http://www.w3.org/2000/svg', 'svg');
    icon.setAttribute('class', 'profeedwp-flip-external-icon');
    icon.setAttribute('viewBox', '0 0 24 24');
    icon.setAttribute('fill', 'none');
    icon.setAttribute('stroke', 'currentColor');
    icon.setAttribute('stroke-width', '1.7');
    icon.setAttribute('stroke-linecap', 'round');
    icon.setAttribute('stroke-linejoin', 'round');
    icon.setAttribute('aria-hidden', 'true');
    icon.setAttribute('focusable', 'false');
    const arrow = doc.createElementNS('http://www.w3.org/2000/svg', 'path');
    arrow.setAttribute('d', 'M14 3h7v7M21 3 11 13M10 3H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-5');
    icon.append(arrow);
    link.append(icon);
    header.append(link);
  }
  back.append(header, text);
  inner.append(front, back);
  card.append(inner);
  return card;
}

export function enhanceFlipCards(root, theme) {
  const win = root.ownerDocument.defaultView;
  const doc = root.ownerDocument;
  const cards = [...root.querySelectorAll('.profeedwp-flip-card')];
  const states = cards.map(card => {
    const front = card.querySelector('.profeedwp-flip-front');
    const back = card.querySelector('.profeedwp-flip-back');
    const open = card.querySelector('.profeedwp-flip-open');
    return { card, front, back, open, suppressed: false, hovered: false };
  });
  const cleanups = [];
  let disposed = false;
  let pointer = null;
  let dragged = false;
  const on = (target, type, callback, options) => {
    target.addEventListener(type, callback, options);
    cleanups.push(() => target.removeEventListener(type, callback, options));
  };
  const layout = () => {
    if (theme !== 'fan') return;
    const width = root.clientWidth;
    const wide = width >= 768;
    root.toggleAttribute('data-fan-wide', wide);
    if (!wide) {
      root.style.removeProperty('height');
      return;
    }
    const size = Math.min(260, (width - 128) / (1 + 0.63 * Math.max(0, cards.length - 1)));
    const height = size / 0.8;
    root.style.setProperty('--fan-card-width', `${size}px`);
    root.style.height = `${height * 1.14 + 112}px`;
    const opened = cards.findIndex(card => card.dataset.flipped === 'true');
    const hovered = states.findIndex(state => state.hovered);
    // Restored focus after a mouse click must not hold a closed card above the fan.
    const keyboardFocused = doc.activeElement?.matches(':focus-visible')
      ? cards.findIndex(card => card.contains(doc.activeElement))
      : -1;
    const focused = opened >= 0 ? opened : hovered >= 0 ? hovered : keyboardFocused;
    cards.forEach((card, index) => {
      const middle = (cards.length - 1) / 2;
      const t = middle ? (index - middle) / middle : 0;
      let x = (index - middle) * size * 0.63;
      if (focused >= 0 && index !== focused) {
        x += Math.sign(index - focused) * (Math.max(0, size - Math.abs(index - focused) * size * 0.63) + size * 0.12);
      }
      const limit = (width - size) / 2 - 16;
      x = Math.max(-limit, Math.min(limit, x));
      card.style.setProperty('--fan-x', `${x}px`);
      card.style.setProperty('--fan-y', `${focused === index ? 12 : 52 + t * t * height * 0.14}px`);
      card.style.setProperty('--fan-angle', `${focused === index ? 0 : t * 14}deg`);
      card.style.zIndex = String(focused === index ? 20 : cards.length - index);
    });
  };
  const setOpen = (state, value, focus = false) => {
    if (value && theme === 'fan')
      states.forEach(other => {
        if (other !== state) setOpen(other, false);
      });
    const transferFocus = (value ? state.front : state.back).contains(doc.activeElement);
    state.card.dataset.flipped = String(value);
    state.open.setAttribute('aria-expanded', String(value));
    const shown = value ? state.back : state.front;
    const hidden = value ? state.front : state.back;
    shown.setAttribute('aria-hidden', 'false');
    shown.removeAttribute('inert');
    if (focus || transferFocus)
      (value ? state.back.querySelector('.profeedwp-flip-text') : state.open).focus({ preventScroll: true });
    hidden.setAttribute('aria-hidden', 'true');
    hidden.setAttribute('inert', '');
    layout();
  };
  on(
    root,
    'pointerdown',
    event => {
      pointer = { x: event.clientX, y: event.clientY };
      dragged = false;
      if (theme === 'flip' && event.pointerType === 'touch' && event.target.closest('.profeedwp-flip-open')) {
        // Reveal after a completed tap; suppress the native mouse-focus compatibility event.
        event.preventDefault();
      }
    },
    true,
  );
  on(
    win,
    'pointermove',
    event => {
      if (pointer && Math.hypot(event.clientX - pointer.x, event.clientY - pointer.y) > 8) dragged = true;
    },
    true,
  );
  on(
    win,
    'pointerup',
    () => {
      pointer = null;
    },
    true,
  );
  on(
    win,
    'pointercancel',
    () => {
      pointer = null;
      dragged = true;
    },
    true,
  );
  on(
    root,
    'click',
    event => {
      if (dragged && event.detail !== 0) {
        event.preventDefault();
        event.stopPropagation();
      }
    },
    true,
  );
  if (theme === 'flip') {
    on(root, 'pointerup', event => {
      if (event.pointerType !== 'touch' || dragged) return;
      const state = states.find(item => item.open === event.target.closest('.profeedwp-flip-open'));
      if (state) {
        state.suppressed = false;
        setOpen(state, true);
      }
    });
    on(doc, 'pointerdown', event => {
      if (event.pointerType !== 'touch') return;
      states.forEach(state => {
        if (!state.card.contains(event.target) && state.card.dataset.flipped === 'true') {
          state.suppressed = true;
          setOpen(state, false);
        }
      });
    });
  }
  states.forEach(state => {
    const { card, front, back, open } = state;
    card.setAttribute('data-flip-ready', '');
    setOpen(state, false);
    const image = front.querySelector('img');
    const ratio = () => {
      if (image.naturalWidth && image.naturalHeight)
        card.style.setProperty('--flip-natural-ratio', `${image.naturalWidth} / ${image.naturalHeight}`);
    };
    on(image, 'load', ratio);
    ratio();
    const close = () => {
      state.suppressed = true;
      setOpen(state, false, true);
    };
    const text = back.querySelector('.profeedwp-flip-text');
    if (theme === 'fan') {
      on(card, 'click', event => {
        if (event.target.closest('a') || (!doc.getSelection()?.isCollapsed && doc.getSelection()?.toString())) return;
        setOpen(state, card.dataset.flipped !== 'true', true);
      });
    }
    on(card, 'keydown', event => {
      if (event.key === 'Escape') {
        event.preventDefault();
        close();
      } else if (
        (event.key === 'Enter' || event.key === ' ') &&
        ((theme === 'fan' && event.target === text) || (theme === 'flip' && event.target === open))
      ) {
        event.preventDefault();
        state.suppressed = false;
        setOpen(state, card.dataset.flipped !== 'true', true);
      }
    });
    on(card, 'pointerenter', event => {
      if (
        event.pointerType !== 'mouse' ||
        event.buttons ||
        !win.matchMedia('(hover: hover) and (pointer: fine)').matches
      )
        return;
      state.hovered = true;
      state.suppressed = false;
      if (theme === 'flip' && !state.suppressed && !pointer) setOpen(state, true);
      layout();
    });
    on(card, 'pointerleave', event => {
      state.hovered = false;
      state.suppressed = false;
      if (theme === 'flip' && event.pointerType !== 'touch') {
        state.suppressed = true;
        setOpen(state, false);
      }
      layout();
    });
    on(card, 'focusin', () => {
      // Keyboard focus reveals Flip without a click-toggle or pinned state.
      if (theme === 'flip' && !pointer && !state.suppressed && card.dataset.flipped !== 'true') setOpen(state, true);
      layout();
    });
    on(card, 'focusout', event => {
      // Focus can temporarily be on the document body between blur and focusin.
      // Keep the back open when moving between its text and external link.
      if (card.contains(event.relatedTarget)) return;
      Promise.resolve().then(() => {
        if (disposed || card.contains(doc.activeElement)) return;
        if (theme === 'flip' && !state.hovered) {
          state.suppressed = false;
          setOpen(state, false);
        }
        layout();
      });
    });
  });
  const observer = typeof win.ResizeObserver === 'function' ? new win.ResizeObserver(layout) : null;
  observer?.observe(root);
  on(win, 'resize', layout);
  layout();
  return () => {
    disposed = true;
    observer?.disconnect();
    cleanups.forEach(cleanup => cleanup());
    root.removeAttribute('data-fan-wide');
    root.style.removeProperty('height');
    root.style.removeProperty('--fan-card-width');
    states.forEach(({ card, front, back }) => {
      card.removeAttribute('data-flip-ready');
      card.removeAttribute('data-flipped');
      ['--fan-x', '--fan-y', '--fan-angle', '--flip-natural-ratio', 'z-index'].forEach(property =>
        card.style.removeProperty(property),
      );
      [front, back].forEach(face => {
        face.removeAttribute('inert');
        face.removeAttribute('aria-hidden');
      });
    });
  };
}
