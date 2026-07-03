// Save
import { useBlockProps } from '@wordpress/block-editor';

function createSave(columnCssUnit = '') {
  return function save({ attributes }) {
    const {
      companyUrl,
      postsToShow,
      showImages,
      showDate,
      showText,
      showLikeCount,
      showCommentCount,
      showOnlyWithImages,
      textTruncationType,
      textTruncationLimit,
      textTruncationLimitNoImage,
      layout,
      columns,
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
      customFontSize,
      fontSizeSlug,
      imageAspectRatio,
      gridGap,
      carouselShowScrollbar,
      carouselDraggable,
      carouselHideOverflow,
      listMediaLeft,
      listMediaLeftCover,
    } = attributes;

    const getColumnCssValue = value => (columnCssUnit ? `${value}${columnCssUnit}` : value);

    const effectivePostsToShow = Math.min(postsToShow || 5, 99);
    const effectiveLayout = layout || 'grid';
    const effectiveTheme = theme || 'default';
    const effectiveShowLikeCount = !!showLikeCount;
    const effectiveShowCommentCount = !!showCommentCount;
    const effectiveRefreshInterval = Math.max(300, refreshInterval || 3600);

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
        data-show-like-count={effectiveShowLikeCount}
        data-show-comment-count={effectiveShowCommentCount}
        data-show-only-with-images={showOnlyWithImages}
        data-text-truncation-type={textTruncationType}
        data-text-truncation-limit={textTruncationLimit}
        data-text-truncation-limit-no-image={textTruncationLimitNoImage}
        data-layout={effectiveLayout}
        data-columns={columns}
        data-columns-sm={columnsSm}
        data-columns-lg={columnsLg}
        data-refresh-interval={effectiveRefreshInterval}
        data-theme={effectiveTheme}
        data-custom-card-background-color={customCardBackgroundColor || ''}
        data-custom-card-background-gradient={customCardBackgroundGradient || ''}
        data-custom-text-color={customTextColor || ''}
        data-custom-hover-background-color={customHoverBackgroundColor || ''}
        data-custom-hover-text-color={customHoverTextColor || ''}
        data-custom-border-radius={customBorderRadius !== undefined ? customBorderRadius : ''}
        data-image-aspect-ratio={imageAspectRatio || 'auto'}
        data-font-size={customFontSize !== undefined ? customFontSize : ''}
        data-font-size-slug={fontSizeSlug || ''}
        data-grid-gap={gridGap !== undefined ? gridGap : 20}
        data-carousel-show-scrollbar={carouselShowScrollbar}
        data-carousel-draggable={carouselDraggable}
        data-carousel-hide-overflow={carouselHideOverflow}
        data-list-media-left={!!listMediaLeft}
        data-list-media-left-cover={!!listMediaLeftCover}
        style={{
          '--columns-sm': getColumnCssValue(columnsSm),
          '--columns': getColumnCssValue(columns),
          '--columns-lg': getColumnCssValue(columnsLg),
          '--lf-grid-gap': `${gridGap !== undefined ? gridGap : 20}px`,
          // Apply custom colors and styles as CSS variables
          ...(customCardBackgroundColor && {
            '--lf-background-color': customCardBackgroundColor,
          }),
          ...(customCardBackgroundGradient && {
            '--lf-background-color': customCardBackgroundGradient,
          }),
          ...(customTextColor && { '--lf-text-color': customTextColor }),
          ...(customHoverBackgroundColor && {
            '--lf-hover-background-color': customHoverBackgroundColor,
          }),
          ...(customHoverTextColor && {
            '--lf-hover-text-color': customHoverTextColor,
          }),
          ...(customBorderRadius !== undefined &&
            customBorderRadius !== null && {
              '--lf-border-radius': `${customBorderRadius}px`,
              '--lf-image-border-radius': `${customBorderRadius}px`,
            }),
          ...(imageAspectRatio &&
            imageAspectRatio !== 'auto' && {
              '--lf-aspect-ratio': imageAspectRatio,
            }),
          ...(customFontSize !== undefined &&
            customFontSize !== null && {
              '--lf-font-size-base': `${customFontSize}px`,
            }),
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

export const saveWithPxColumnVariables = createSave('px');

export default createSave();
