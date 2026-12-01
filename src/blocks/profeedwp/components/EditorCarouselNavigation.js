import { useEffect } from '@wordpress/element';
import { __ } from '@wordpress/i18n';
import { mountCarouselNavigation } from '../carousel';

export default function EditorCarouselNavigation({ trackRef, mode }) {
  useEffect(() => {
    const track = trackRef.current;
    const win = track.ownerDocument.defaultView;
    const rtl = () => win.getComputedStyle(track).direction === 'rtl';
    const getPosition = () => {
      const slides = Array.from(track.children);
      const end = Math.max(0, track.scrollWidth - track.clientWidth);
      if (end < 2 || !slides.length) return { stops: [0], offset: 0 };
      const edge = rtl() ? 'right' : 'left';
      const origin = slides[0].getBoundingClientRect()[edge];
      const stops = slides.map(slide => Math.abs(slide.getBoundingClientRect()[edge] - origin))
        .filter(stop => stop < end - 1);
      return { stops: [...stops, end], offset: Math.abs(track.scrollLeft) };
    };
    return mountCarouselNavigation(track, mode, {
      getPosition,
      goTo(_index, offset) {
        track.scrollTo({
          left: rtl() ? -offset : offset,
          behavior: win.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth',
        });
      },
      subscribe(sync) {
        const observer = win.ResizeObserver ? new win.ResizeObserver(sync) : null;
        const observe = () => {
          observer?.disconnect();
          observer?.observe(track);
          Array.from(track.children).forEach(slide => observer?.observe(slide));
          sync();
        };
        const children = new win.MutationObserver(observe);
        children.observe(track, { childList: true });
        track.addEventListener('scroll', sync, { passive: true });
        win.addEventListener('resize', sync);
        observe();
        return () => {
          observer?.disconnect();
          children.disconnect();
          track.removeEventListener('scroll', sync);
          win.removeEventListener('resize', sync);
        };
      },
    }, {
      previous: __('Previous post', 'profeed'),
      next: __('Next post', 'profeed'),
      position: __('Go to carousel position %1$d of %2$d', 'profeed'),
    });
  }, [trackRef, mode]);

  return null;
}
