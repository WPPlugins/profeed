import { useEffect, useState } from '@wordpress/element';
import { __ } from '@wordpress/i18n';

export default function EditorCarouselArrows({ trackRef }) {
  const [edges, setEdges] = useState({ start: true, end: true });

  useEffect(() => {
    const track = trackRef.current;
    const win = track.ownerDocument.defaultView;
    const sync = () => {
      const distance = Math.abs(track.scrollLeft);
      const start = distance < 2;
      const end = track.scrollWidth - track.clientWidth - distance < 2;
      setEdges(current => current.start === start && current.end === end ? current : { start, end });
    };
    const observer = typeof win.ResizeObserver === 'function' ? new win.ResizeObserver(sync) : null;
    const observeSlides = () => {
      observer?.disconnect();
      observer?.observe(track);
      Array.from(track.children).forEach(slide => observer?.observe(slide));
      sync();
    };
    const childrenObserver = new win.MutationObserver(observeSlides);
    childrenObserver.observe(track, { childList: true });
    track.addEventListener('scroll', sync, { passive: true });
    win.addEventListener('resize', sync);
    observeSlides();
    return () => {
      childrenObserver.disconnect();
      observer?.disconnect();
      track.removeEventListener('scroll', sync);
      win.removeEventListener('resize', sync);
    };
  }, [trackRef]);

  const move = direction => {
    const track = trackRef.current;
    const win = track.ownerDocument.defaultView;
    const rtl = win.getComputedStyle(track).direction === 'rtl';
    const edge = rtl ? 'right' : 'left';
    const slides = Array.from(track.children);
    if (!slides.length) return;

    const origin = slides[0].getBoundingClientRect()[edge];
    const offset = Math.abs(track.scrollLeft);
    const stops = slides.map(slide => Math.abs(slide.getBoundingClientRect()[edge] - origin));
    const target = direction > 0
      ? stops.find(stop => stop > offset + 2) ?? track.scrollWidth - track.clientWidth
      : stops.reverse().find(stop => stop < offset - 2) ?? 0;
    track.scrollTo({
      left: rtl ? -target : target,
      behavior: win.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth',
    });
  };

  return (
    <div className="profeedwp-carousel-arrows" hidden={edges.start && edges.end}>
      <button className="profeedwp-carousel-arrow profeedwp-carousel-arrow--previous" type="button" aria-label={__('Previous post', 'profeed')} disabled={edges.start} onClick={() => move(-1)} />
      <button className="profeedwp-carousel-arrow profeedwp-carousel-arrow--next" type="button" aria-label={__('Next post', 'profeed')} disabled={edges.end} onClick={() => move(1)} />
    </div>
  );
}
