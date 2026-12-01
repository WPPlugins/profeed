import { createOutlineIcon, outlinePaths } from './icons';

export function getCarouselNavigation(value, legacyArrows = false) {
  return ['dots', 'arrows', 'none'].includes(value) ? value : legacyArrows ? 'arrows' : 'none';
}

const MIN_CARD_WIDTH = 270;
const MAX_CARD_WIDTH = 280;

export function observeResponsiveCarousel(track, gap, countSlides, onResize) {
  const parent = track.parentElement;
  const win = track.ownerDocument.defaultView;
  const resize = () => {
    const style = win.getComputedStyle(parent);
    const available = parent.clientWidth - parseFloat(style.paddingLeft) - parseFloat(style.paddingRight);
    const count = countSlides();
    if (available <= 0 || count === 0) return;

    const fit = Math.floor((available + gap) / (MIN_CARD_WIDTH + gap));
    const visible = Math.max(1, Math.min(count, fit));
    const cardLimit = parseFloat(style.getPropertyValue('--lf-responsive-card-limit')) || MAX_CARD_WIDTH;
    const width = Math.min(cardLimit, (available - (visible - 1) * gap) / visible);
    const trackWidth = width * visible + (visible - 1) * gap;
    if (track.style.getPropertyValue('--lf-carousel-card-width') === `${width}px` &&
        parent.style.getPropertyValue('--lf-carousel-track-width') === `${trackWidth}px`) return;

    track.style.setProperty('--lf-carousel-card-width', `${width}px`);
    parent.style.setProperty('--lf-carousel-track-width', `${trackWidth}px`);
    onResize?.();
  };

  resize();
  const observer = win.ResizeObserver ? new win.ResizeObserver(resize) : null;
  observer?.observe(parent);
  // A viewport change can cross the mobile breakpoint without resizing the feed.
  win.addEventListener('resize', resize);
  return () => {
    observer?.disconnect();
    win.removeEventListener('resize', resize);
    track.style.removeProperty('--lf-carousel-card-width');
    parent.style.removeProperty('--lf-carousel-track-width');
  };
}

export function mountCarouselNavigation(track, mode, { getPosition, goTo, subscribe }, labels) {
  const doc = track.ownerDocument;
  const controls = doc.createElement('div');
  controls.className = `profeedwp-carousel-${mode}`;
  controls.hidden = true;
  track.after(controls);

  function button(label) {
    const element = doc.createElement('button');
    element.type = 'button';
    element.setAttribute('aria-label', label);
    controls.append(element);
    return element;
  }

  function addArrow(direction, label, step) {
    const arrow = button(label);
    arrow.className = `profeedwp-carousel-arrow profeedwp-carousel-arrow--${direction}`;
    arrow.append(createOutlineIcon(doc, outlinePaths.chevron));
    arrow.addEventListener('click', () => {
      const { stops, offset } = getPosition();
      const position = step > 0
        ? stops.findIndex(stop => stop > offset + 1)
        : stops.findLastIndex(stop => stop < offset - 1);
      if (position >= 0) goTo(position, stops[position]);
    });
    return arrow;
  }

  const previous = mode === 'arrows' ? addArrow('previous', labels.previous, -1) : null;
  const next = mode === 'arrows' ? addArrow('next', labels.next, 1) : null;

  function sync() {
    const { stops, offset } = getPosition();
    controls.hidden = stops.length < 2;
    if (previous && next) {
      previous.disabled = offset <= 1;
      next.disabled = offset >= stops.at(-1) - 1;
      return;
    }
    if (controls.hidden) return;

    const active = stops.reduce((closest, stop, index) =>
      Math.abs(stop - offset) < Math.abs(stops[closest] - offset) ? index : closest, 0);
    const last = stops.length - 1;
    const start = Math.max(0, Math.min(active - 2, last - 4));
    const end = Math.min(start + 4, last);
    const focused = controls.contains(doc.activeElement) ? doc.activeElement : null;
    Array.from(controls.children).forEach(dot => {
      const index = Number(dot.dataset.position);
      if (index < start || index > end) dot.remove();
    });
    let existing = controls.firstElementChild;
    for (let index = start; index <= end; index++) {
      const label = labels.position.replace('%1$d', index + 1).replace('%2$d', stops.length);
      let dot = existing;
      if (Number(existing?.dataset.position) === index) {
        existing = existing.nextElementSibling;
      } else {
        dot = button(label);
        controls.insertBefore(dot, existing);
        dot.className = 'profeedwp-carousel-dot';
        dot.dataset.position = index;
      }
      dot.setAttribute('aria-label', label);
      if (index === active) dot.setAttribute('aria-current', 'true');
      else dot.removeAttribute('aria-current');
    }
    if (focused && !controls.contains(focused)) {
      controls.querySelector('[aria-current="true"]')?.focus({ preventScroll: true });
    }
  }

  if (mode === 'dots') {
    controls.addEventListener('click', event => {
      const dot = event.target.closest('button');
      if (!dot) return;
      const position = Number(dot.dataset.position);
      goTo(position, getPosition().stops[position]);
    });
    controls.addEventListener('keydown', event => {
      const dot = event.target.closest('button');
      if (!dot) return;
      const { stops } = getPosition();
      const rtl = doc.defaultView.getComputedStyle(track).direction === 'rtl';
      const index = Number(dot.dataset.position);
      const keys = {
        ArrowLeft: index + (rtl ? 1 : -1),
        ArrowRight: index + (rtl ? -1 : 1),
        Home: 0,
        End: stops.length - 1,
      };
      if (!Object.hasOwn(keys, event.key)) return;
      event.preventDefault();
      const position = Math.max(0, Math.min(keys[event.key], stops.length - 1));
      goTo(position, stops[position]);
      controls.querySelector(`[data-position="${position}"]`)?.focus({ preventScroll: true });
    });
  }

  const unsubscribe = subscribe(sync);
  sync();
  return () => {
    unsubscribe();
    controls.remove();
  };
}
