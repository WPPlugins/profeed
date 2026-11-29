import { useEffect, useRef } from '@wordpress/element';
import { __ } from '@wordpress/i18n';
import { createFlipCard, enhanceFlipCards, selectFlipPosts } from '../flip-cards';
import { shouldShowLinkedInLogo } from '../linkedin-logo';
import EditorCarouselArrows from './EditorCarouselArrows';

export default function FlipPostsPreview({ posts, theme, count, layout, showLinkedInLogo, showArrows }) {
  const root = useRef(null);
  const activeLayout = theme === 'fan' ? 'fan' : layout;
  useEffect(() => {
    const element = root.current;
    const selected = selectFlipPosts(posts, theme, count);
    const labels = {
      imageAlt: __('LinkedIn post', 'profeed'),
      open: __('Read LinkedIn post', 'profeed'),
      link: __('View on LinkedIn', 'profeed'),
      empty: __('No post text available.', 'profeed'),
      text: __('LinkedIn post text', 'profeed'),
    };
    const showLogo = shouldShowLinkedInLogo(showLinkedInLogo, theme);
    element.replaceChildren(...selected.map(post => createFlipCard(post, element.ownerDocument, labels, showLogo)));
    // The preview uses native scrolling; the public carousel receives Swiper enhancement.
    element.classList.toggle('profeedwp-editor-carousel', activeLayout === 'carousel');
    if (!selected.length)
      element.append(element.ownerDocument.createTextNode(__('No LinkedIn posts with images found.', 'profeed')));
    const preventNavigation = event => {
      if (event.target.closest('.profeedwp-flip-link')) event.preventDefault();
    };
    element.addEventListener('click', preventNavigation);
    const cleanup = enhanceFlipCards(element, theme);
    return () => {
      cleanup();
      element.removeEventListener('click', preventNavigation);
    };
  }, [posts, theme, count, activeLayout, showLinkedInLogo]);
  const track = <div ref={root} className={`profeedwp-feed-posts profeedwp-feed-${activeLayout}`} />;
  return showArrows && activeLayout === 'carousel' ? <>{track}<EditorCarouselArrows trackRef={root} /></> : track;
}
