// editor
import apiFetch from "@wordpress/api-fetch";
import {
  InspectorControls,
  useBlockProps,
  useSetting,
} from "@wordpress/block-editor";
import {
  Button,
  ColorPalette,
  FontSizePicker,
  GradientPicker,
  Notice,
  PanelBody,
  RangeControl,
  SelectControl,
  Spinner,
  TabPanel,
  TextControl,
  ToggleControl,
} from "@wordpress/components";
import { useEffect, useRef, useState } from "@wordpress/element";
import { __ } from "@wordpress/i18n";
import React from "react";

import ThemePreview, { allThemes, freeThemes, getThemeName, ProThemeDialog } from "./components/ThemePreview";
import EditorCarouselNavigation from "./components/EditorCarouselNavigation";
import FlipPostsPreview from "./components/FlipPostsPreview";
import { isFlipTheme } from "./flip-cards";
import { linkedInPath, shouldShowLinkedInLogo, usesFooterLinkedInLogo } from "./linkedin-logo";
import { getFeedErrorMessage as publicFeedErrorMessage } from "./feed-errors";
import { getFontSizeStyles } from "./typography";
import { getCarouselNavigation, observeResponsiveCarousel } from "./carousel";
import { outlinePaths } from "./icons";
import { truncatePostText } from "./post-text";

function EngagementCount({ type, label, count }) {
  return (
    <span className={`profeedwp-feed-post-${type === "heart" ? "likes" : "comments"}`}>
      <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
        <path d={outlinePaths[type]} />
      </svg>
      <span className="profeedwp-visually-hidden">{label} </span>
      <span className="profeedwp-count">{count}</span>
    </span>
  );
}

function CarouselOrPosts({
  layout,
  carouselShowScrollbar,
  navigationMode,
  responsive,
  carouselHideOverflow,
  columns,
  columnsSm,
  columnsLg,
  gridGap,
  classNamePrefix,
  children,
}) {
  const containerRef = useRef(null);
  const isCarousel = layout === "carousel";

  // For editor, just show a simple scrollable layout for carousel
  const className = `${classNamePrefix}${isCarousel ? " profeedwp-editor-carousel" : ""}`;
  const style = isCarousel
    ? {
        display: "flex",
        overflowX: "auto",
        overflowY: carouselHideOverflow ? "hidden" : "visible",
        gap: 0,
        padding: "10px 0",
        scrollbarWidth: carouselShowScrollbar ? "thin" : "none",
        msOverflowStyle: carouselShowScrollbar ? "auto" : "none",
        // Ensure CSS variables are available for editor sizing
        ["--lf-grid-gap"]: `${gridGap}px`,
        ["--columns-sm"]: String(columnsSm || 1),
        ["--columns"]: String(columns || columnsSm || 1),
        ["--columns-lg"]: String(columnsLg || columns || columnsSm || 1),
      }
    : undefined;

  useEffect(() => {
    const el = containerRef.current;
    if (!el || !isCarousel) return;
    if (responsive) return observeResponsiveCarousel(el, gridGap, () => el.childElementCount);

    const compute = () => {
      const containerWidth = el.clientWidth || 0;
      const gapPx = gridGap;
      const currentCols =
        containerWidth >= 1024
          ? columnsLg || columns || columnsSm || 1
          : containerWidth >= 768
            ? columns || columnsSm || 1
            : columnsSm || 1;
      const cols = Math.max(1, parseInt(currentCols, 10) || 1);
      // Compute slide width based on container and gaps
      const baseSlideWidth = Math.max(
        120,
        (containerWidth - (cols - 1) * gapPx) / cols,
      );
      // Reserve ~15% of one slide for the peek
      const peekPx = Math.round(baseSlideWidth * 0.15);
      const slideWidth = Math.max(120, baseSlideWidth - peekPx / cols);
      el.style.setProperty("--editor-slide-width", `${slideWidth}px`);
      el.style.setProperty("--editor-peek", `${peekPx}px`);
      el.style.paddingRight = `${peekPx}px`;
    };

    compute();

    let ro;
    if (typeof ResizeObserver !== "undefined") {
      ro = new ResizeObserver(() => compute());
      ro.observe(el);
    }
    window.addEventListener("resize", compute);

    return () => {
      window.removeEventListener("resize", compute);
      if (ro) ro.disconnect();
    };
  }, [columnsSm, columns, columnsLg, gridGap, isCarousel, responsive, React.Children.count(children)]);

  const track = (
    <div ref={containerRef} className={className} style={style}>
      {isCarousel
        ? React.Children.map(children, (child, index) => (
            <div key={index} className="profeedwp-editor-slide">
              {child}
            </div>
          ))
        : children}
    </div>
  );
  return navigationMode !== "none"
    ? <>{track}<EditorCarouselNavigation trackRef={containerRef} mode={navigationMode} /></>
    : track;
}

const FREE_REFRESH_INTERVAL_SECONDS = 43200;
const FALLBACK_FEED_SMART_URL =
  "/wp-json/profeedwp/v1/linkedin/company-posts/smart";

function buildFeedRequestUrl(baseUrl, params) {
  const url = new URL(baseUrl || FALLBACK_FEED_SMART_URL, window.location.href);

  Object.entries(params).forEach(([key, value]) => {
    url.searchParams.set(key, value);
  });

  return url.toString();
}

function getFeedErrorMessage(error) {
  return publicFeedErrorMessage(error, {
    temporaryFailure: __("Temporary failure: we could not refresh your LinkedIn feed. Please try again in a few minutes.", "profeed"),
    cooldown: __("Refresh cooldown is active. Please wait before forcing another refresh.", "profeed"),
  });
}

function isRefreshCooldownError(error) {
  return (
    (error?.error || error?.code || error?.data?.error) ===
    "REFRESH_COOLDOWN_ACTIVE"
  );
}

async function parseFeedResponse(response) {
  const data = await response.json().catch(() => null);

  if (!response.ok) {
    const error = new Error(
      data?.message || `HTTP error! status: ${response.status}`,
    );
    error.code = data?.error || data?.code;
    error.status = response.status;
    throw error;
  }

  return data;
}

export default function Edit(props) {
  const { attributes, setAttributes } = props;
  const [posts, setPosts] = useState([]);
  const [loading, setLoading] = useState(false);
  const [scraping, setScraping] = useState(false);
  const [error, setError] = useState(null);
  const [lastFetchedUrl, setLastFetchedUrl] = useState(null);
  const [previewTheme, setPreviewTheme] = useState(null);
  const clientSettings = window.profeedwpSettings || {};
  const isPremiumPackage = !!clientSettings.isPremiumPackage;
  const showProMarketing = !!clientSettings.showProMarketing;
  const proFeaturesUrl =
    clientSettings.proFeaturesUrl || "https://profeedwp.com/pricing/";
  const proUpgradeText = __(
    "Need more layouts, multiple feeds, faster refreshes, advanced styling, or agency workflows? ProFeed Pro adds more themes, custom colors, font sizing, border radius, spacing controls, and priority support.",
    "profeed",
  );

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
    compactCards,
    columnsMode,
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
    customBorderWidth,
    customFontSize,
    fontSizeSlug,
    imageAspectRatio,
    gridGap,
    carouselShowScrollbar,
    carouselNavigation,
    carouselDraggable,
    carouselHideOverflow,
    listMediaLeft,
    listMediaLeftCover,
  } = attributes;

  const freeLayouts = ["grid", "list"];
  const effectiveTheme =
    isPremiumPackage || freeThemes.includes(theme || "default")
      ? theme || "default"
      : "default";
  const usesFlipCards = isFlipTheme(effectiveTheme);
  const effectiveShowLinkedInLogo = shouldShowLinkedInLogo(showLinkedInLogo ?? (compactCards ? true : undefined), effectiveTheme);
  const showFooterLogo = effectiveShowLinkedInLogo && usesFooterLinkedInLogo(effectiveTheme);
  const isFan = effectiveTheme === "fan";
  const effectiveLayout =
    isPremiumPackage || freeLayouts.includes(layout || "grid")
      ? layout || "grid"
      : "grid";
  const supportsResponsiveColumns = !isFan && ["grid", "carousel"].includes(effectiveLayout);
  const usesResponsiveColumns = supportsResponsiveColumns && columnsMode === "responsive";
  const navigationMode = isPremiumPackage && !isFan && effectiveLayout === "carousel"
    ? getCarouselNavigation(carouselNavigation) : "none";
  const postLimit = clientSettings.postLimit ?? (isPremiumPackage ? 99 : 5);
  const effectivePostsToShow = Math.min(postsToShow || 6, postLimit);
  const effectiveRefreshInterval = isPremiumPackage
    ? Math.max(300, refreshInterval || 3600)
    : FREE_REFRESH_INTERVAL_SECONDS;
  const effectiveImageAspectRatio = imageAspectRatio || "auto";
  const effectiveGridGap =
    isPremiumPackage && gridGap !== undefined ? gridGap : 20;
  const effectiveShowOnlyWithImages =
    isPremiumPackage && showOnlyWithImages;

  const blockProps = useBlockProps({
    className: `profeedwp-feed${effectiveTheme && effectiveTheme !== "default" ? ` profeedwp-feed--${effectiveTheme}` : ""}`,
    style: {
      // Apply custom colors and styles as CSS variables
      ...(isPremiumPackage && customCardBackgroundColor && {
        "--lf-background-color": customCardBackgroundColor,
      }),
      ...(isPremiumPackage && customCardBackgroundGradient && {
        "--lf-background-color": customCardBackgroundGradient,
      }),
      ...(isPremiumPackage && customTextColor && { "--lf-text-color": customTextColor }),
      ...(isPremiumPackage && customHoverBackgroundColor && {
        "--lf-hover-background-color": customHoverBackgroundColor,
      }),
      ...(isPremiumPackage && customHoverTextColor && {
        "--lf-hover-text-color": customHoverTextColor,
      }),
      ...(isPremiumPackage && customBorderRadius !== undefined && {
        "--lf-border-radius": `${customBorderRadius}px`,
        "--lf-image-border-radius": `${customBorderRadius}px`,
      }),
      ...(isPremiumPackage && customBorderWidth != null && {
        "--lf-custom-border-width": `${customBorderWidth}px`,
      }),
      ...(effectiveImageAspectRatio &&
        effectiveImageAspectRatio !== "auto" && {
          "--lf-aspect-ratio": effectiveImageAspectRatio,
        }),
      ...(isPremiumPackage && getFontSizeStyles(customFontSize, fontSizeSlug)),
    },
  });

  // Use theme-provided color palette and gradients in controls
  const themeColors =
    typeof useSetting === "function" ? useSetting("color.palette") : undefined;
  const themeGradients =
    typeof useSetting === "function"
      ? useSetting("color.gradients")
      : undefined;
  const themeFontSizes =
    typeof useSetting === "function"
      ? useSetting("typography.fontSizes")
      : undefined;

  // Fetch posts from API
  const fetchPosts = async ({ preserveError = false } = {}) => {
    setLoading(true);

    if (!preserveError) {
      setError(null);
    }

    try {
      const url = buildFeedRequestUrl(clientSettings.feedSmartUrl, {
        company_url: companyUrl,
        page_size: effectivePostsToShow,
      });
      const response = await fetch(url);
      const data = await parseFeedResponse(response);

      if (data.success && data.posts) {
        setPosts(data.posts.slice(0, effectivePostsToShow));
        setLastFetchedUrl(companyUrl);
      } else {
        throw new Error("Invalid API response format");
      }
    } catch (err) {
      if (!preserveError) {
        setError(getFeedErrorMessage(err));
      }
    } finally {
      setLoading(false);
    }
  };

  // Force rescrape posts for the company
  const forceScrape = async () => {
    setScraping(true);
    setError(null);

    try {
      const data = await apiFetch({
        path: "/profeedwp/v1/linkedin/company-posts/scrape",
        method: "POST",
        data: {
          company_url: companyUrl,
          comments: false,
        },
      });

      if (data.success) {
        // After successful scrape, fetch the updated posts
        await fetchPosts();
      } else {
        throw new Error(data.message || getFeedErrorMessage({}));
      }
    } catch (err) {
      setError(getFeedErrorMessage(err));

      if (isRefreshCooldownError(err)) {
        await fetchPosts({ preserveError: true });
      }
    } finally {
      setScraping(false);
    }
  };

  // Fetch posts when postsToShow changes (but not companyUrl to avoid requests while typing)
  useEffect(() => {
    if (companyUrl) {
      fetchPosts();
    }
  }, [postsToShow]);


  // Clear previous posts and errors when companyUrl changes to avoid showing stale data
  useEffect(() => {
    setPosts([]);
    setError(null);
  }, [companyUrl]);

  // Auto-set aspect ratio for gallery theme if not already set
  useEffect(() => {
    if (theme === "gallery" && imageAspectRatio === "auto") {
      setAttributes({ imageAspectRatio: "1" });
    }
  }, [theme, imageAspectRatio]);

  // Format date for display
  const formatDate = (dateString) => {
    const date = new Date(dateString);
    if (Number.isNaN(date.getTime())) return __("Invalid date", "profeed");
    return date.toLocaleDateString(document.documentElement.lang || "en-US", {
      year: "numeric",
      month: "short",
      day: "numeric",
    });
  };

  const getPostAvatarUrl = (post) => {
    return post.company_avatar_url || "";
  };

  const getMediaItemUrl = (item) => {
    if (!item) return "";
    if (typeof item === "string") return item.trim();

    return (
      item.image_url ||
      item.url ||
      item.media_url ||
      item.src ||
      item.thumbnail_url ||
      item.thumbnail ||
      item.preview_url ||
      item.original_url ||
      ""
    );
  };

  const isVideoMediaItem = (item, post) => {
    const mediaType = String(item?.type || item?.media_type || item?.content_type || "").toLowerCase();
    const mimeType = String(item?.mime_type || item?.mime || "").toLowerCase();

    return Boolean(
      item?.is_video ||
        item?.video_url ||
        mediaType.includes("video") ||
        mimeType.includes("video") ||
        post?.is_video,
    );
  };

  const getPostMediaItems = (post) => {
    const mediaItems = Array.isArray(post.media_items)
      ? post.media_items
          .map((item) => ({
            isVideo: isVideoMediaItem(item, post),
            url: getMediaItemUrl(item),
          }))
          .filter((item) => item.url)
      : [];

    if (mediaItems.length > 0) {
      return mediaItems;
    }

    return post.image_url
      ? [{ isVideo: Boolean(post.is_video), url: post.image_url }]
      : [];
  };

  const getPostAuthorName = (post) => {
    if (typeof post.author === "string" && post.author.trim()) {
      return post.author.trim();
    }

    const explicitName =
      post.author_name ||
      post.actor_name ||
      post.person_name ||
      post.profile_name ||
      post.company_name ||
      post.organization_name ||
      post.company?.name ||
      post.company?.localizedName ||
      post.organization?.name ||
      post.author?.name ||
      post.author?.localizedName ||
      "";

    if (explicitName) {
      return explicitName;
    }

    const pagePath = String(post.company_url || "").match(
      /\/(?:company|showcase)\/([^/?#]+)/i,
    )?.[1];

    if (!pagePath) {
      return "";
    }

    try {
      return decodeURIComponent(pagePath).replace(/[-_]+/g, " ").trim();
    } catch {
      return pagePath.replace(/[-_]+/g, " ").trim();
    }
  };

  const getAvatarInitials = (name) => {
    const words = String(name || "")
      .trim()
      .split(/\s+/)
      .filter(Boolean);

    if (!words.length) {
      return "in";
    }

    return words
      .slice(0, 2)
      .map((word) => word.charAt(0).toUpperCase())
      .join("");
  };

  const LinkedInLogo = () => (
    <svg
      className="profeedwp-feed-linkedin-logo"
      viewBox="0 0 24 24"
      aria-label="LinkedIn"
      role="img"
      focusable="false"
    >
      <path
        fill="currentColor"
        d={linkedInPath}
      />
    </svg>
  );

  const MediaItem = ({ mediaItem }) => (
    <div className="profeedwp-feed-post-media-item">
      <img
        src={mediaItem.url}
        alt={__("LinkedIn post", "profeed")}
        onError={(e) => {
          e.target.style.display = "none";
        }}
      />
      {mediaItem.isVideo && (
        <div
          className="profeedwp-feed-post-video-overlay"
          style={{
            position: "absolute",
            top: "50%",
            left: "50%",
            transform: "translate(-50%, -50%)",
            backgroundColor: "rgba(0, 0, 0, 0.7)",
            borderRadius: "50%",
            padding: "12px",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            color: "white",
            pointerEvents: "none",
            zIndex: 1,
          }}
        >
          <svg
            className="profeedwp-feed-post-play-icon"
            viewBox="0 0 24 24"
            fill="currentColor"
            width="32"
            height="32"
            style={{
              marginLeft: "2px",
            }}
          >
            <path d="M8 5v14l11-7z" />
          </svg>
        </div>
      )}
    </div>
  );

  const EditorPostMedia = ({ mediaItems }) => {
    if (mediaItems.length > 1) {
      return (
        <div className="profeedwp-feed-post-image profeedwp-feed-post-image--carousel">
          <div className="profeedwp-feed-post-media-carousel">
            <div className="profeedwp-feed-post-media-track">
              {mediaItems.map((mediaItem, mediaIndex) => (
                <MediaItem
                  key={`${mediaItem.url}-${mediaIndex}`}
                  mediaItem={mediaItem}
                />
              ))}
            </div>
          </div>
          <span className="profeedwp-feed-post-media-count">
            1/{mediaItems.length}
          </span>
          <span
            className="profeedwp-feed-post-media-arrow profeedwp-feed-post-media-arrow--previous"
            aria-disabled="true"
          />
          <span
            className="profeedwp-feed-post-media-arrow profeedwp-feed-post-media-arrow--next"
            aria-disabled="true"
          />
        </div>
      );
    }

    return (
      <div className="profeedwp-feed-post-image">
        <MediaItem mediaItem={mediaItems[0]} />
      </div>
    );
  };

  // Truncate text based on settings and emphasize first paragraph
  const truncateText = (text, hasImage = false) => {
    if (!text) return "";

    const limit = hasImage ? textTruncationLimit : textTruncationLimitNoImage;
    const finalText = truncatePostText(text, limit, textTruncationType, compactCards);

    // Split by line breaks to find first paragraph
    const lines = finalText.split("\n");
    if (lines.length > 1 && lines[0].trim()) {
      const firstParagraph = lines[0].trim();
      const restOfText = lines.slice(1).join("\n").trim();

      if (restOfText) {
        return (
          <span>
            <span className="profeedwp-first-paragraph">{firstParagraph}</span>
            <br />
            {restOfText}
          </span>
        );
      } else {
        return (
          <span className="profeedwp-first-paragraph">{firstParagraph}</span>
        );
      }
    }

    return finalText;
  };

  // Get theme class
  const getThemeClass = () => {
    return theme !== "default" ? `profeedwp-feed--${theme}` : "";
  };

  const themeTiles = isPremiumPackage ? allThemes : [...freeThemes, ...allThemes.filter((item) => !freeThemes.includes(item))];
  const themeOptions = (isPremiumPackage ? allThemes : freeThemes).map((themeOption) => ({
    label: getThemeName(themeOption),
    value: themeOption,
  }));
  const layoutOptions = [
    { label: __("Grid", "profeed"), value: "grid" },
    { label: __("List", "profeed"), value: "list" },
    ...(isPremiumPackage
      ? [
          { label: __("Carousel", "profeed"), value: "carousel" },
          { label: __("Masonry", "profeed"), value: "masonry" },
        ]
      : []),
  ];

  useEffect(() => {
    if (isPremiumPackage) return;

    const nextAttributes = {};

    if (!["grid", "list"].includes(layout)) {
      nextAttributes.layout = "grid";
    }

    if (!freeThemes.includes(theme)) {
      nextAttributes.theme = "default";
    }

    if ((postsToShow || 0) > postLimit) {
      nextAttributes.postsToShow = postLimit;
    }

    if (refreshInterval !== FREE_REFRESH_INTERVAL_SECONDS) {
      nextAttributes.refreshInterval = FREE_REFRESH_INTERVAL_SECONDS;
    }

    if (showLikeCount) nextAttributes.showLikeCount = false;
    if (showCommentCount) nextAttributes.showCommentCount = false;
    if (showOnlyWithImages) nextAttributes.showOnlyWithImages = false;
    if (customCardBackgroundColor) nextAttributes.customCardBackgroundColor = undefined;
    if (customCardBackgroundGradient) nextAttributes.customCardBackgroundGradient = undefined;
    if (customTextColor) nextAttributes.customTextColor = undefined;
    if (customHoverBackgroundColor) nextAttributes.customHoverBackgroundColor = undefined;
    if (customHoverTextColor) nextAttributes.customHoverTextColor = undefined;
    if (customBorderRadius !== undefined) nextAttributes.customBorderRadius = undefined;
    if (customBorderWidth !== undefined) nextAttributes.customBorderWidth = undefined;
    if (customFontSize !== undefined) nextAttributes.customFontSize = undefined;
    if (fontSizeSlug) nextAttributes.fontSizeSlug = undefined;

    if (Object.keys(nextAttributes).length > 0) {
      setAttributes(nextAttributes);
    }
  }, [
    isPremiumPackage,
    layout,
    theme,
    postsToShow,
    postLimit,
    refreshInterval,
    showLikeCount,
    showCommentCount,
    showOnlyWithImages,
    customCardBackgroundColor,
    customCardBackgroundGradient,
    customTextColor,
    customHoverBackgroundColor,
    customHoverTextColor,
    customBorderRadius,
    customBorderWidth,
    customFontSize,
    fontSizeSlug,
    setAttributes,
  ]);


  return (
    <div>
      <InspectorControls>
        <PanelBody title={__("Feed Settings", "profeed")} initialOpen={true}>
          <TextControl
            label={__("LinkedIn Page URL", "profeed")}
            value={companyUrl}
            onChange={(value) => setAttributes({ companyUrl: value })}
            placeholder={__(
              "https://www.linkedin.com/company/your-page-name",
              "profeed",
            )}
            help={__(
              "Enter a full LinkedIn Company or Showcase Page URL. School Pages are not supported yet.",
              "profeed",
            )}
          />
          <Button
            variant="primary"
            onClick={fetchPosts}
            disabled={loading || !companyUrl}
            style={{ marginBottom: "8px" }}
          >
            {loading
              ? __("Loading...", "profeed")
              : __("Set Page", "profeed")}
          </Button>
          <Button
            variant="secondary"
            onClick={forceScrape}
            disabled={scraping || loading || !companyUrl}
            style={{ marginBottom: "16px" }}
          >
            {scraping ? __("Fetching..", "profeed") : __("Force fetch", "profeed")}
          </Button>
          <RangeControl
            label={__("Posts to Show", "profeed")}
            value={isFan ? Math.min(postsToShow || 5, 6) : effectivePostsToShow}
            onChange={(value) => setAttributes({ postsToShow: Math.min(value ?? 5, isFan ? 6 : postLimit) })}
            min={1}
            max={isFan ? 6 : postLimit}
            help={
              isFan ? __("Fan shows up to six posts with images.", "profeed") : isPremiumPackage
                ? __("Number of posts to display", "profeed")
                : postLimit === 6
                  ? __("This site keeps its original Free limit of 6 posts per feed.", "profeed")
                  : __("Free feeds can show up to 5 posts.", "profeed")
            }
          />
          {showProMarketing && (
            <Button href={proFeaturesUrl} target="_blank" rel="noopener noreferrer" variant="link">
              {__("Upgrade to Pro to show up to 99 posts", "profeed")}
            </Button>
          )}
          {isPremiumPackage ? (
            <RangeControl
              label={__("Refresh Interval (seconds)", "profeed")}
              value={effectiveRefreshInterval}
              onChange={(value) => setAttributes({ refreshInterval: value })}
              min={300}
              max={86400}
              step={300}
              help={__("How often to refresh the feed (5 minutes to 24 hours)", "profeed")}
            />
          ) : (
            <p style={{ marginTop: "8px", color: "#555" }}>
              {__(
                "Feeds refresh automatically about every 12 hours. Need faster refreshes? Upgrade to Pro.",
                "profeed",
              )}
            </p>
          )}
        </PanelBody>
        <PanelBody
          title={__("Display Settings", "profeed")}
          initialOpen={false}
        >
          {isFan && <p>{__("Fan uses image fronts and full-text backs, with up to six cards. On narrow screens, cards scroll horizontally.", "profeed")}</p>}
          {!isFan && <SelectControl
            label={__("Layout", "profeed")}
            value={effectiveLayout}
            options={layoutOptions}
            onChange={(value) => setAttributes({ layout: value })}
            help={
              !isPremiumPackage
                ? __("Get masonry and carousel layouts with Pro.", "profeed")
                : undefined
            }
          />}
          {!usesFlipCards && effectiveLayout === "list" && (
            <ToggleControl
              label={__("Show media on the left", "profeed")}
              checked={!!listMediaLeft}
              onChange={(value) => setAttributes({ listMediaLeft: value })}
              help={__(
                "When enabled, image/video appears to the left of text for list layout.",
                "profeed",
              )}
            />
          )}
          {!usesFlipCards && effectiveLayout === "list" && listMediaLeft && (
            <ToggleControl
              label={__("Cover left side with media", "profeed")}
              checked={!!listMediaLeftCover}
              onChange={(value) => setAttributes({ listMediaLeftCover: value })}
              help={__(
                "Makes the left media span the full height and width of its side.",
                "profeed",
              )}
            />
          )}
          <ToggleControl
            label={__("Show LinkedIn Logo", "profeed")}
            checked={effectiveShowLinkedInLogo}
            onChange={(value) => setAttributes({ showLinkedInLogo: value })}
          />
          {!usesFlipCards && <>
          <ToggleControl
            label={__("Show Images", "profeed")}
            checked={showImages}
            onChange={(value) => setAttributes({ showImages: value })}
          />
          <ToggleControl
            label={__("Show Date", "profeed")}
            checked={showDate}
            onChange={(value) => setAttributes({ showDate: value })}
          />
          <ToggleControl
            label={__("Show Text", "profeed")}
            checked={showText}
            onChange={(value) => setAttributes({ showText: value })}
          />
          {isPremiumPackage && (
            <>
              <ToggleControl
                label={__("Show Like Count", "profeed")}
                checked={showLikeCount}
                onChange={(value) => setAttributes({ showLikeCount: value })}
              />
              <ToggleControl
                label={__("Show Comment Count", "profeed")}
                checked={showCommentCount}
                onChange={(value) =>
                  setAttributes({ showCommentCount: value })
                }
              />
            </>
          )}
          {isPremiumPackage && (
            <ToggleControl
              label={__("Show Only Posts with Images", "profeed")}
              checked={showOnlyWithImages}
              onChange={(value) => setAttributes({ showOnlyWithImages: value })}
              help={__(
                "Filter to only display posts that have an image",
                "profeed",
              )}
            />
          )}
          </>}
          {usesFlipCards && !isFan && <p>{__("Hover to read; move away to return to the image. On touchscreens, tap to read and tap outside to close.", "profeed")}</p>}
        </PanelBody>
        {isPremiumPackage && (
        !usesFlipCards && <PanelBody title={__("Text Settings", "profeed")} initialOpen={false}>
          <>
          <SelectControl
            label={__("Text Truncation Type", "profeed")}
            value={textTruncationType}
            options={[
              { label: __("Words", "profeed"), value: "words" },
              { label: __("Characters", "profeed"), value: "characters" },
            ]}
            onChange={(value) => setAttributes({ textTruncationType: value })}
            help={__("Choose how to limit the text length", "profeed")}
          />
          <RangeControl
            label={__("Text Limit (Cards with Images)", "profeed")}
            value={textTruncationLimit}
            onChange={(value) => setAttributes({ textTruncationLimit: value })}
            min={10}
            max={textTruncationType === "words" ? 200 : 1000}
            step={textTruncationType === "words" ? 5 : 50}
            help={textTruncationType === "words"
              ? __("Maximum words for cards with images (less space available)", "profeed")
              : __("Maximum characters for cards with images (less space available)", "profeed")}
          />
          <RangeControl
            label={__("Text Limit (Text-Only Cards)", "profeed")}
            value={textTruncationLimitNoImage}
            onChange={(value) =>
              setAttributes({ textTruncationLimitNoImage: value })
            }
            min={10}
            max={textTruncationType === "words" ? 200 : 1000}
            step={textTruncationType === "words" ? 5 : 50}
            help={textTruncationType === "words"
              ? __("Maximum words for text-only cards (more space available)", "profeed")
              : __("Maximum characters for text-only cards (more space available)", "profeed")}
          />
          </>
        </PanelBody>
        )}

        {!isFan && <PanelBody
          title={
            layout === "carousel"
              ? __("Grid Settings (Controls Visible Cards)", "profeed")
              : __("Grid Settings", "profeed")
          }
          initialOpen={false}
        >
          {supportsResponsiveColumns && (
            <SelectControl
              label={__("Columns", "profeed")}
              value={columnsMode}
              options={[
                { label: __("Responsive", "profeed"), value: "responsive" },
                { label: __("Manual", "profeed"), value: "manual" },
              ]}
              onChange={(value) => setAttributes({ columnsMode: value })}
            />
          )}
          {!usesResponsiveColumns && <>
            <RangeControl
              label={__("Columns (Mobile)", "profeed")}
              value={columnsSm}
              onChange={(value) => setAttributes({ columnsSm: value })}
              min={1}
              max={3}
            />
            <RangeControl
              label={__("Columns (Tablet)", "profeed")}
              value={columns}
              onChange={(value) => setAttributes({ columns: value })}
              min={1}
              max={4}
            />
            <RangeControl
              label={__("Columns (Desktop)", "profeed")}
              value={columnsLg}
              onChange={(value) => setAttributes({ columnsLg: value })}
              min={1}
              max={6}
            />
          </>}
        </PanelBody>}

        {!isFan && isPremiumPackage && layout === "carousel" && (
          <PanelBody
            title={__("Carousel Settings", "profeed")}
            initialOpen={false}
          >
            <ToggleControl
              label={__("Show Scrollbar", "profeed")}
              checked={carouselShowScrollbar}
              onChange={(value) =>
                setAttributes({ carouselShowScrollbar: value })
              }
              help={__(
                "Toggle horizontal scrollbar visibility for the carousel",
                "profeed",
              )}
            />
            <SelectControl
              label={__("Navigation", "profeed")}
              value={navigationMode}
              options={[
                { label: __("Dots", "profeed"), value: "dots" },
                { label: __("Arrows", "profeed"), value: "arrows" },
                { label: __("None", "profeed"), value: "none" },
              ]}
              onChange={(value) => setAttributes({ carouselNavigation: value })}
            />
            <ToggleControl
              label={__("Enable Drag to Scroll", "profeed")}
              checked={carouselDraggable}
              onChange={(value) => setAttributes({ carouselDraggable: value })}
              help={__(
                "Allow dragging with mouse/touch to scroll the carousel",
                "profeed",
              )}
            />
            <ToggleControl
              label={__("Hide Overflow", "profeed")}
              checked={carouselHideOverflow}
              onChange={(value) =>
                setAttributes({ carouselHideOverflow: value })
              }
              help={__(
                "Hide cards that extend beyond the carousel container to prevent overlap with other content",
                "profeed",
              )}
            />
          </PanelBody>
        )}

        {showProMarketing && (
          <PanelBody title={__("ProFeed Pro", "profeed")} initialOpen={false}>
            <p style={{ marginTop: 0 }}>
              {proUpgradeText}
            </p>
            <Button
              variant="secondary"
              href={proFeaturesUrl}
              target="_blank"
              rel="noopener noreferrer"
            >
              {__("View Pro features", "profeed")}
            </Button>
          </PanelBody>
        )}
      </InspectorControls>
      <InspectorControls group="styles">
        <PanelBody className="profeedwp-theme-panel" title={__("Theme", "profeed")} initialOpen={true}>
          <div style={{ marginBottom: "16px" }}>
            <label
              style={{
                display: "block",
                marginBottom: "8px",
                fontWeight: "500",
              }}
            >
              {__("Choose Theme", "profeed")}
            </label>
            <div
              style={{
                display: "grid",
                gridTemplateColumns: "1fr 1fr",
                gap: "8px",
              }}
            >
              {themeTiles.map((themeOption) => (
                <ThemePreview
                  key={themeOption}
                  theme={themeOption}
                  isSelected={effectiveTheme === themeOption}
                  isProPreview={!isPremiumPackage && !freeThemes.includes(themeOption)}
                  onClick={(event) => {
                    if (!isPremiumPackage && !freeThemes.includes(themeOption)) {
                      event.currentTarget.focus({ preventScroll: true });
                      setPreviewTheme(themeOption);
                    } else {
                      setAttributes({ theme: themeOption });
                    }
                  }}
                />
              ))}
            </div>
          </div>

          <SelectControl
            label={__("Theme", "profeed")}
            value={effectiveTheme}
            options={themeOptions}
            onChange={(value) => setAttributes({ theme: value })}
          />
        </PanelBody>
        <PanelBody className="profeedwp-container-panel" title={__("Container", "profeed")} initialOpen={false}>
          <p>{__("Padding and margin around the entire feed.", "profeed")}</p>
        </PanelBody>
        {!isFan && (
        <PanelBody title={__("Card Layout", "profeed")} initialOpen={false}>
          <SelectControl
            label={__("Image Aspect Ratio", "profeed")}
            value={effectiveImageAspectRatio}
            options={[
              { label: __("Auto (Original)", "profeed"), value: "auto" },
              { label: __("Square (1:1)", "profeed"), value: "1" },
              { label: __("Portrait (4:5)", "profeed"), value: "4/5" },
              { label: __("Landscape (5:4)", "profeed"), value: "5/4" },
              { label: __("Classic (4:3)", "profeed"), value: "4/3" },
              { label: __("Widescreen (16:9)", "profeed"), value: "16/9" },
              { label: __("Photo (3:2)", "profeed"), value: "3/2" },
              { label: __("Panoramic (2:1)", "profeed"), value: "2/1" },
            ]}
            onChange={(value) => setAttributes({ imageAspectRatio: value })}
            help={__("Choose the aspect ratio for post images", "profeed")}
          />
          {isPremiumPackage && (
            <RangeControl
              label={__("Grid Gap", "profeed")}
              value={gridGap}
              onChange={(value) => setAttributes({ gridGap: value })}
              min={0}
              max={60}
              help={__("Space between cards in pixels", "profeed")}
            />
          )}
        </PanelBody>
        )}
        {isPremiumPackage && (
        <PanelBody title={__("Card Styles", "profeed")} initialOpen={false}>
          <>
          <RangeControl
            label={__("Border Radius", "profeed")}
            value={customBorderRadius}
            onChange={(value) => setAttributes({ customBorderRadius: value })}
            min={0}
            max={50}
            help={__("Card corner roundness in pixels", "profeed")}
          />
          <RangeControl
            label={__("Border Width", "profeed")}
            value={customBorderWidth}
            onChange={(value) => setAttributes({ customBorderWidth: value })}
            min={0}
            max={10}
            allowReset
            help={__("Card border thickness in pixels", "profeed")}
          />
          <div style={{ marginBottom: "16px" }}>
            <label
              style={{
                display: "block",
                marginBottom: "8px",
                fontWeight: "500",
              }}
            >
              {__("Font Size", "profeed")}
            </label>
            <FontSizePicker
              value={customFontSize ?? (Array.isArray(themeFontSizes)
                ? themeFontSizes.find(size => size.slug === fontSizeSlug)?.size
                : undefined)}
              fontSizes={
                Array.isArray(themeFontSizes) ? themeFontSizes : undefined
              }
              fallbackFontSize={16}
              onChange={(value, { slug } = {}) =>
                setAttributes({ customFontSize: value, fontSizeSlug: slug })
              }
            />
          </div>
          <div style={{ marginBottom: "16px" }}>
            <label
              style={{
                display: "block",
                marginBottom: "8px",
                fontWeight: "500",
              }}
            >
              {__("Card Background", "profeed")}
            </label>
            <TabPanel
              className="background-picker-tabs"
              activeClass="active-tab"
              tabs={[
                {
                  name: "color",
                  title: __("Color", "profeed"),
                  className: "tab-color",
                },
                {
                  name: "gradient",
                  title: __("Gradient", "profeed"),
                  className: "tab-gradient",
                },
              ]}
            >
              {(tab) => (
                <div style={{ marginTop: "12px" }}>
                  {tab.name === "color" && (
                    <div>
                      <ColorPalette
                        value={customCardBackgroundColor}
                        colors={
                          Array.isArray(themeColors) ? themeColors : undefined
                        }
                        onChange={(color) => {
                          setAttributes({
                            customCardBackgroundColor: color,
                            customCardBackgroundGradient: undefined,
                          });
                        }}
                      />
                      {customCardBackgroundColor && (
                        <Button
                          isSmall
                          variant="secondary"
                          onClick={() =>
                            setAttributes({
                              customCardBackgroundColor: undefined,
                            })
                          }
                          style={{ marginTop: "8px" }}
                        >
                          {__("Clear Color", "profeed")}
                        </Button>
                      )}
                    </div>
                  )}
                  {tab.name === "gradient" && (
                    <div>
                      <GradientPicker
                        value={customCardBackgroundGradient}
                        gradients={
                          Array.isArray(themeGradients)
                            ? themeGradients
                            : undefined
                        }
                        onChange={(gradient) => {
                          setAttributes({
                            customCardBackgroundGradient: gradient,
                            customCardBackgroundColor: undefined,
                          });
                        }}
                      />
                      {customCardBackgroundGradient && (
                        <Button
                          isSmall
                          variant="secondary"
                          onClick={() =>
                            setAttributes({
                              customCardBackgroundGradient: undefined,
                            })
                          }
                          style={{ marginTop: "8px" }}
                        >
                          {__("Clear Gradient", "profeed")}
                        </Button>
                      )}
                    </div>
                  )}
                </div>
              )}
            </TabPanel>
          </div>

          <div style={{ marginBottom: "16px" }}>
            <label
              style={{
                display: "block",
                marginBottom: "8px",
                fontWeight: "500",
              }}
            >
              {__("Text Color", "profeed")}
            </label>
            <ColorPalette
              value={customTextColor}
              colors={Array.isArray(themeColors) ? themeColors : undefined}
              onChange={(color) => setAttributes({ customTextColor: color })}
            />
          </div>

          <div style={{ marginBottom: "16px" }}>
            <label
              style={{
                display: "block",
                marginBottom: "8px",
                fontWeight: "500",
              }}
            >
              {__("Hover Background Color", "profeed")}
            </label>
            <ColorPalette
              value={customHoverBackgroundColor}
              colors={Array.isArray(themeColors) ? themeColors : undefined}
              onChange={(color) =>
                setAttributes({ customHoverBackgroundColor: color })
              }
            />
          </div>

          <div style={{ marginBottom: "16px" }}>
            <label
              style={{
                display: "block",
                marginBottom: "8px",
                fontWeight: "500",
              }}
            >
              {__("Hover Text Color", "profeed")}
            </label>
            <ColorPalette
              value={customHoverTextColor}
              colors={Array.isArray(themeColors) ? themeColors : undefined}
              onChange={(color) =>
                setAttributes({ customHoverTextColor: color })
              }
            />
          </div>

          {(customCardBackgroundColor ||
            customCardBackgroundGradient ||
            customTextColor ||
            customHoverBackgroundColor ||
            customHoverTextColor ||
            customBorderRadius !== undefined ||
            customBorderWidth !== undefined ||
            customFontSize !== undefined ||
            fontSizeSlug) && (
            <div
              style={{
                marginTop: "16px",
                padding: "12px",
                background: "#f0f0f0",
                borderRadius: "4px",
              }}
            >
              <button
                onClick={() =>
                  setAttributes({
                    customCardBackgroundColor: undefined,
                    customCardBackgroundGradient: undefined,
                    customTextColor: undefined,
                    customHoverBackgroundColor: undefined,
                    customHoverTextColor: undefined,
                    customBorderRadius: undefined,
                    customBorderWidth: undefined,
                    customFontSize: undefined,
                    fontSizeSlug: undefined,
                  })
                }
                style={{
                  background: "none",
                  border: "1px solid #ccc",
                  padding: "4px 8px",
                  fontSize: "12px",
                  cursor: "pointer",
                  borderRadius: "3px",
                }}
              >
                {__("Reset to Theme Defaults", "profeed")}
              </button>
            </div>
          )}
          </>
        </PanelBody>
        )}
      </InspectorControls>
      {!isPremiumPackage && previewTheme && (
        <ProThemeDialog
          theme={previewTheme}
          previewBaseUrl={clientSettings.themePreviewBaseUrl}
          upgradeUrl={proFeaturesUrl}
          onClose={() => setPreviewTheme(null)}
        />
      )}
      <div
        {...blockProps}
        data-theme={effectiveTheme}
        data-compact-cards={compactCards ? "true" : undefined}
        data-columns-mode={usesResponsiveColumns ? "responsive" : undefined}
        style={{
          ...(blockProps.style || {}),
          "--columns-sm": columnsSm,
          "--columns": columns,
          "--columns-lg": columnsLg,
          "--lf-grid-gap": `${effectiveGridGap}px`,
          ...(effectiveImageAspectRatio &&
            effectiveImageAspectRatio !== "auto" && {
              "--lf-aspect-ratio": effectiveImageAspectRatio,
            }),
          ...(isPremiumPackage && getFontSizeStyles(customFontSize, fontSizeSlug)),
        }}
      >
        <div className="profeedwp-feed-header">
          <h3>{__("ProFeedWP Preview", "profeed")}</h3>
          <button
            onClick={fetchPosts}
            disabled={loading || scraping}
            className="components-button is-secondary"
          >
            {loading || scraping
              ? __("Refreshing...", "profeed")
              : __("Refresh", "profeed")}
          </button>
        </div>

        {error && (
          <Notice status="warning" isDismissible={false}>
            {error}
          </Notice>
        )}

        {(loading || scraping) && (
          <div className="profeedwp-feed-loading">
            <Spinner />
            <p>
              {scraping
                ? __("Fetching LinkedIn posts...", "profeed")
                : __("Loading LinkedIn posts...", "profeed")}
            </p>
          </div>
        )}

        {!loading &&
          !scraping &&
          !error &&
          companyUrl &&
          lastFetchedUrl !== companyUrl && (
            <div className="profeedwp-feed-setup">
              <div
                style={{
                  textAlign: "center",
                  padding: "24px 16px",
                  background: "#f8f9fa",
                  border: "1px dashed #ddd",
                  borderRadius: "8px",
                  color: "#666",
                }}
              >
                <p style={{ margin: 0 }}>
                  {__(
                    "Press “Set Page” to load a preview for this URL.",
                    "profeed",
                  )}
                </p>
              </div>
            </div>
          )}

        {!loading &&
          !scraping &&
          !error &&
          posts.length === 0 &&
          companyUrl &&
          lastFetchedUrl === companyUrl && (
            <div className="profeedwp-feed-empty">
              <p>
                {__(
                  "No posts found. Check your LinkedIn Page URL.",
                  "profeed",
                )}
              </p>
            </div>
          )}

        {!companyUrl && (
          <div className="profeedwp-feed-setup">
            <div
              style={{
                textAlign: "center",
                padding: "40px 20px",
                background: "#f8f9fa",
                border: "2px dashed #ddd",
                borderRadius: "8px",
                color: "#666",
              }}
            >
              <p style={{ margin: "0 0 20px 0", fontSize: "16px" }}>
                {__(
                  "Add a LinkedIn Company or Showcase Page URL in 'Feed Settings' to display its posts.",
                  "profeed",
                )}
              </p>
              <p style={{ margin: "0", fontSize: "14px", fontStyle: "italic" }}>
                {__(
                  "Example: https://www.linkedin.com/showcase/your-showcase-name",
                  "profeed",
                )}
              </p>
            </div>
          </div>
        )}

        {!loading && !scraping && posts.length > 0 && usesFlipCards && (
          <FlipPostsPreview
            posts={posts}
            theme={effectiveTheme}
            count={effectivePostsToShow}
            layout={effectiveLayout}
            showLinkedInLogo={effectiveShowLinkedInLogo}
            navigationMode={navigationMode}
            responsive={usesResponsiveColumns}
            gridGap={effectiveGridGap}
            showScrollbar={carouselShowScrollbar}
          />
        )}
        {!loading && !scraping && posts.length > 0 && !usesFlipCards && (
          <CarouselOrPosts
            layout={effectiveLayout}
            carouselShowScrollbar={carouselShowScrollbar}
            navigationMode={navigationMode}
            responsive={usesResponsiveColumns}
            carouselHideOverflow={carouselHideOverflow}
            columns={columns}
            columnsSm={columnsSm}
            columnsLg={columnsLg}
            gridGap={effectiveGridGap}
            classNamePrefix={`profeedwp-feed-posts profeedwp-feed-${effectiveLayout}${effectiveLayout === "list" && listMediaLeft ? " profeedwp-feed-list--media-left" : ""}${effectiveLayout === "list" && listMediaLeft && listMediaLeftCover ? " profeedwp-feed-list--media-left-cover" : ""}`}
          >
            {posts
              .filter((post) =>
                effectiveShowOnlyWithImages ? getPostMediaItems(post).length > 0 : true,
              )
              .map((post, index) => {
                const mediaItems = showImages ? getPostMediaItems(post) : [];
                const hasImage = mediaItems.length > 0;

                // Create custom style object for post cards
                const postCardStyle = {
                  ...(isPremiumPackage && customCardBackgroundColor && {
                    backgroundColor: customCardBackgroundColor,
                  }),
                  ...(isPremiumPackage && customCardBackgroundGradient && {
                    background: customCardBackgroundGradient,
                  }),
                  ...(isPremiumPackage && customTextColor && { color: customTextColor }),
                  ...(isPremiumPackage && customBorderRadius !== undefined && {
                    borderRadius: `${customBorderRadius}px`,
                  }),
                };

                const postTextStyle = {
                  ...(isPremiumPackage && customTextColor && { color: customTextColor }),
                };
                const avatarUrl = getPostAvatarUrl(post);
                const authorName = getPostAuthorName(post);
                const avatarInitials = getAvatarInitials(authorName);
                const postText = showText && post.text && (
                  <div
                    className={`profeedwp-feed-post-text${fontSizeSlug ? ` has-${fontSizeSlug}-font-size` : ""}`}
                    style={postTextStyle}
                  >
                    {truncateText(post.text, hasImage)}
                  </div>
                );
                const postMeta = (showDate || showLikeCount || showCommentCount) && (
                  <div className="profeedwp-feed-post-meta">
                    {showDate && post.date_published && (
                      <div className="profeedwp-feed-post-date" style={postTextStyle}>
                        {formatDate(post.date_published)}
                      </div>
                    )}
                    {showLikeCount && (
                      <EngagementCount type="heart" label={__("Likes", "profeed")} count={post.engagement_likes ?? post.likes ?? "-"} />
                    )}
                    {showCommentCount && (
                      <EngagementCount type="comment" label={__("Comments", "profeed")} count={post.engagement_comments ?? post.comments_count ?? "-"} />
                    )}
                  </div>
                );

                return (
                  <div
                    key={post.id || index}
                    className="profeedwp-feed-post-link"
                    style={{ cursor: "default", position: "relative" }}
                    title={__("Preview only - links are disabled in editor", "profeed")}
                  >
                    <div
                      className={`profeedwp-feed-post ${!hasImage ? "profeedwp-feed-post--no-image" : ""}`}
                      style={postCardStyle}
                    >
                      {hasImage && <EditorPostMedia mediaItems={mediaItems} />}

                      <div className="profeedwp-feed-post-content">
                        {effectiveTheme === "social" && (
                          <div className="profeedwp-feed-post-social-header">
                            <div
                              className="profeedwp-feed-post-avatar"
                              aria-label={authorName || __("LinkedIn page", "profeed")}
                            >
                              <span className="profeedwp-feed-post-avatar-fallback">
                                {avatarInitials}
                              </span>
                              {avatarUrl && (
                                <img
                                  src={avatarUrl}
                                  alt=""
                                  onError={(e) => {
                                    e.target.style.display = "none";
                                  }}
                                />
                              )}
                            </div>
                            {effectiveShowLinkedInLogo && <LinkedInLogo />}
                          </div>
                        )}
                        {effectiveTheme !== "social" && effectiveShowLinkedInLogo && !showFooterLogo ? (
                          <div className="profeedwp-feed-post-body">
                            {postText}
                            <LinkedInLogo />
                          </div>
                        ) : postText}

                        {showFooterLogo ? (
                          <div className="profeedwp-feed-post-footer">
                            {postMeta}
                            <LinkedInLogo />
                          </div>
                        ) : postMeta}
                      </div>
                    </div>
                  </div>
                );
              })}
          </CarouselOrPosts>
        )}
      </div>
    </div>
  );
}
