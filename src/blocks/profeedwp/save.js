// Save
import { useBlockProps } from '@wordpress/block-editor';
import { getFontSizeStyles } from './typography';
import { getCarouselNavigation } from './carousel';

const FREE_REFRESH_INTERVAL_SECONDS = 43200;

function createSave(columnCssUnit = '', legacyFontSize = false, legacy = false) {
  return function save({ attributes }) {
    const {
      companyUrl,
      postsToShow,
      showImages,
      showDate,
      showText,
      showLinkedInLogo,
      showLikeCount,
      showCommentCount,
      showOnlyWithImages,
      textTruncationType,
      textTruncationLimit,
      textTruncationLimitNoImage,
      layout,
      columns,
      columnsMode,
      compactCards,
      columnsSm,
      columnsLg,
      refreshInterval,
      theme,
      customCardBackgroundColor,
      customCardBackgroundGradient,
      customTextColor,
      customHoverBackgroundColor,
      customHoverTextColor,
      customBorderRadius,
      customBorderWidth,
      customFontSize,
      fontSizeSlug,
      imageAspectRatio,
      gridGap,
      carouselShowScrollbar,
      carouselShowArrows,
      carouselNavigation,
      carouselDraggable,
      carouselHideOverflow,
      listMediaLeft,
      listMediaLeftCover,
    } = attributes;

    const clientSettings =
      typeof window !== 'undefined' ? window.profeedwpSettings || {} : {};
    const isPremiumPackage = !!clientSettings.isPremiumPackage;
    const freeLayouts = ['grid', 'list'];
    const freeThemes = ['default', 'minimal', 'barebone', 'social'];
    const getColumnCssValue = value => (columnCssUnit ? `${value}${columnCssUnit}` : value);

    // Keep previously saved six-post markup valid. The editor and renderers enforce the site's limit.
    const effectivePostsToShow = Math.min(postsToShow || 6, isPremiumPackage ? 99 : 6);
    const effectiveLayout =
      isPremiumPackage || freeLayouts.includes(layout || 'grid') ? layout || 'grid' : 'grid';
    const effectiveTheme =
      isPremiumPackage || freeThemes.includes(theme || 'default') ? theme || 'default' : 'default';
    const effectiveShowLikeCount = isPremiumPackage && !!showLikeCount;
    const effectiveShowCommentCount = isPremiumPackage && !!showCommentCount;
    const effectiveRefreshInterval = isPremiumPackage
      ? Math.max(300, refreshInterval || 3600)
      : FREE_REFRESH_INTERVAL_SECONDS;
    const effectiveImageAspectRatio = imageAspectRatio || 'auto';
    const hasCarousel = isPremiumPackage && effectiveLayout === 'carousel' && effectiveTheme !== 'fan';

    const blockProps = useBlockProps.save({
      className: `profeedwp-feed${effectiveTheme && effectiveTheme !== 'default' ? ` profeedwp-feed--${effectiveTheme}` : ''}`,
    });

    return (
      <div
        {...blockProps}
        data-company-url={companyUrl}
        data-posts-to-show={effectivePostsToShow}
        data-show-images={showImages}
        data-show-date={showDate}
        data-show-text={showText}
        data-show-linkedin-logo={showLinkedInLogo ?? (!legacy && compactCards ? true : undefined)}
        data-show-like-count={effectiveShowLikeCount}
        data-show-comment-count={effectiveShowCommentCount}
        data-show-only-with-images={isPremiumPackage && showOnlyWithImages}
        data-text-truncation-type={textTruncationType}
        data-text-truncation-limit={textTruncationLimit}
        data-text-truncation-limit-no-image={textTruncationLimitNoImage}
        data-layout={effectiveLayout}
        data-compact-cards={!legacy && compactCards ? 'true' : undefined}
        data-columns-mode={!legacy && columnsMode === 'responsive' ? 'responsive' : undefined}
        data-columns={columns}
        data-columns-sm={columnsSm}
        data-columns-lg={columnsLg}
        data-refresh-interval={effectiveRefreshInterval}
        data-theme={effectiveTheme}
        data-custom-card-background-color={isPremiumPackage ? customCardBackgroundColor || '' : ''}
        data-custom-card-background-gradient={isPremiumPackage ? customCardBackgroundGradient || '' : ''}
        data-custom-text-color={isPremiumPackage ? customTextColor || '' : ''}
        data-custom-hover-background-color={isPremiumPackage ? customHoverBackgroundColor || '' : ''}
        data-custom-hover-text-color={isPremiumPackage ? customHoverTextColor || '' : ''}
        data-custom-border-radius={isPremiumPackage && customBorderRadius !== undefined ? customBorderRadius : ''}
        data-image-aspect-ratio={effectiveImageAspectRatio}
        data-font-size={isPremiumPackage && customFontSize !== undefined ? customFontSize : ''}
        data-font-size-slug={isPremiumPackage ? fontSizeSlug || '' : ''}
        data-grid-gap={isPremiumPackage && gridGap !== undefined ? gridGap : 20}
        data-carousel-show-scrollbar={isPremiumPackage && carouselShowScrollbar}
        data-carousel-show-arrows={legacy && hasCarousel && carouselShowArrows ? 'true' : undefined}
        data-carousel-navigation={!legacy && hasCarousel ? getCarouselNavigation(carouselNavigation) : undefined}
        data-carousel-draggable={isPremiumPackage && carouselDraggable}
        data-carousel-hide-overflow={isPremiumPackage && carouselHideOverflow}
        data-list-media-left={!!listMediaLeft}
        data-list-media-left-cover={!!listMediaLeftCover}
        style={{
          '--columns-sm': getColumnCssValue(columnsSm),
          '--columns': getColumnCssValue(columns),
          '--columns-lg': getColumnCssValue(columnsLg),
          '--lf-grid-gap': `${isPremiumPackage && gridGap !== undefined ? gridGap : 20}px`,
          // Apply custom colors and styles as CSS variables
          ...(isPremiumPackage && customCardBackgroundColor && {
            '--lf-background-color': customCardBackgroundColor,
          }),
          ...(isPremiumPackage && customCardBackgroundGradient && {
            '--lf-background-color': customCardBackgroundGradient,
          }),
          ...(isPremiumPackage && customTextColor && { '--lf-text-color': customTextColor }),
          ...(isPremiumPackage && customHoverBackgroundColor && {
            '--lf-hover-background-color': customHoverBackgroundColor,
          }),
          ...(isPremiumPackage && customHoverTextColor && {
            '--lf-hover-text-color': customHoverTextColor,
          }),
          ...(isPremiumPackage &&
            customBorderRadius !== undefined &&
            customBorderRadius !== null && {
              '--lf-border-radius': `${customBorderRadius}px`,
              '--lf-image-border-radius': `${customBorderRadius}px`,
            }),
          ...(!legacy && isPremiumPackage && customBorderWidth != null && {
            '--lf-custom-border-width': `${customBorderWidth}px`,
          }),
          ...(effectiveImageAspectRatio &&
            effectiveImageAspectRatio !== 'auto' && {
              '--lf-aspect-ratio': effectiveImageAspectRatio,
            }),
          ...(isPremiumPackage && legacyFontSize &&
            customFontSize !== undefined &&
            customFontSize !== null && {
              '--lf-font-size-base': `${customFontSize}px`,
            }),
          ...(isPremiumPackage && !legacyFontSize && getFontSizeStyles(customFontSize, fontSizeSlug)),
        }}
      >
        <div className="profeedwp-feed-container">
          <div className="profeedwp-feed-loading">
            <div className="profeedwp-feed-spinner"></div>
            <p>Loading LinkedIn posts...</p>
          </div>
          <div className="profeedwp-feed-error" style={{ display: 'none' }}>
            <p>Oops! Something went wrong while fetching our awesome LinkedIn posts. Mind giving it another try? </p>
          </div>
          <div className="profeedwp-feed-posts" style={{ display: 'none' }}>
            {/* Posts will be populated by JavaScript */}
          </div>
        </div>
      </div>
    );
  };
}

export const saveBeforeCompactCards = createSave('', false, true);
export const saveWithLegacyFontSizes = createSave('', true, true);
export const saveWithPxColumnVariables = createSave('px', true, true);

export default createSave();
