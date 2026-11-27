import Swiper from "swiper";
import { FreeMode, Scrollbar } from "swiper/modules";
import { isFlipTheme, selectFlipPosts, createFlipCard, enhanceFlipCards } from "./flip-cards";
import { getFontSizeStyles } from "./typography";
import { createLinkedInLogo, shouldShowLinkedInLogo, usesFooterLinkedInLogo } from "./linkedin-logo";

function initializeProfeed() {
  const INIT_ATTR = "data-profeedwp-initialized";
  const clientSettings = window.profeedwpSettings || {};
  const isPremiumPackage = !!clientSettings.isPremiumPackage;
  const pendingRequests = new Map();
  const lifecycles = new Map();
  const interactionCleanups = new WeakMap();

  function listen(owner, target, type, callback, options) {
    target.addEventListener(type, callback, options);
    const cleanups = interactionCleanups.get(owner) || [];
    cleanups.push(() => target.removeEventListener(type, callback, options));
    interactionCleanups.set(owner, cleanups);
  }

  function cleanupInteractions(root) {
    if (root.swiper) root.swiper.destroy(true, true);
    [root, ...root.querySelectorAll("*")].forEach((node) => {
      interactionCleanups.get(node)?.forEach((cleanup) => cleanup());
      interactionCleanups.delete(node);
    });
  }

  function safeUrl(value) {
    if (typeof value !== "string" || !value.trim()) return "";
    try {
      const url = new URL(value, window.location.href);
      return ["http:", "https:"].includes(url.protocol) ? value : "";
    } catch {
      return "";
    }
  }
  const fallbackFeedSmartUrl =
    "/wp-json/profeedwp/v1/linkedin/company-posts/smart";
  const freeLayouts = ["grid", "list"];
  const freeThemes = ["default", "minimal", "barebone", "social"];
  const themeClasses = [
    "profeedwp-feed--dark",
    "profeedwp-feed--minimal",
    "profeedwp-feed--corporate",
    "profeedwp-feed--barebone",
    "profeedwp-feed--vibrant",
    "profeedwp-feed--gallery",
    "profeedwp-feed--modern",
    "profeedwp-feed--linkedin",
    "profeedwp-feed--social",
    "profeedwp-feed--fan",
    "profeedwp-feed--flip",
  ];
  const premiumStyleProperties = [
    "--lf-background-color",
    "--lf-text-color",
    "--lf-hover-background-color",
    "--lf-hover-text-color",
    "--lf-border-radius",
    "--lf-image-border-radius",
    "--lf-font-size-base",
    "--lf-font-size-text-with-image",
    "--lf-font-size-text-no-image",
  ];

  function getPublicFeedErrorMessage(error) {
    if (error?.code === "REFRESH_COOLDOWN_ACTIVE") {
      return "The LinkedIn feed is updating. Please check back shortly.";
    }

    return "Our LinkedIn feed is currently unavailable.";
  }

  function buildFeedRequestUrl(baseUrl, params) {
    const url = new URL(baseUrl || fallbackFeedSmartUrl, window.location.href);

    Object.entries(params).forEach(([key, value]) => {
      url.searchParams.set(key, value);
    });

    return url.toString();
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

  function requestFeed(url) {
    if (!pendingRequests.has(url)) {
      const pending = (async () => {
        const response = await fetch(url, { cache: "no-store" });
        const data = await parseFeedResponse(response);
        if (!data?.success || !Array.isArray(data.posts) ||
            data.posts.some((post) => !post || typeof post !== "object" || Array.isArray(post))) {
          throw new Error("Invalid API response format");
        }
        return {
          data,
          cachedAt: response.headers.get("X-ProFeedWP-Cached-At") || "0",
          freshUntil: response.headers.get("X-ProFeedWP-Fresh-Until") || "0",
          hash: response.headers.get("X-ProFeedWP-Content-Hash") || JSON.stringify(data),
          refresh: response.headers.get("X-ProFeedWP-Refresh"),
        };
      })().finally(() => pendingRequests.delete(url));
      pendingRequests.set(url, pending);
    }
    return pendingRequests.get(url);
  }

  function initAllFeeds(root = document) {
    root.querySelectorAll(".profeedwp-feed").forEach((feed) => {
      if (feed.getAttribute(INIT_ATTR) !== "true") initSingleFeed(feed);
    });
  }

  function appendTruncatedText(target, text, hasImage, settingsForText) {
    if (!text) return;

    const cleanText = String(text).trim();
    if (!cleanText) return;

    const limit = hasImage
      ? settingsForText.textTruncationLimit
      : settingsForText.textTruncationLimitNoImage;
    let finalText = cleanText;

    if (settingsForText.textTruncationType === "words") {
      const words = cleanText.split(" ");
      if (words.length > limit) finalText = `${words.slice(0, limit).join(" ")}...`;
    } else if (cleanText.length > limit) {
      const prefix = cleanText.substring(0, limit).replace(/[\uD800-\uDBFF]$/, "\uFFFD");
      finalText = `${prefix}...`;
    }

    const lines = finalText.split("\n");
    if (lines.length > 1 && lines[0].trim()) {
      const first = document.createElement("span");
      first.className = "profeedwp-first-paragraph";
      first.textContent = lines[0].trim();
      target.appendChild(first);
      const rest = lines.slice(1).join("\n").trim();
      if (rest) {
        target.appendChild(document.createElement("br"));
        target.appendChild(document.createTextNode(rest));
      }
      return;
    }

    target.textContent = finalText;
  }

  function formatDate(dateString) {
    const date = new Date(dateString);
    return date.toLocaleDateString("en-US", {
      year: "numeric",
      month: "short",
      day: "numeric",
    });
  }

  function getPostAvatarUrl(post) {
    return safeUrl(post.company_avatar_url);
  }

  function getMediaItemUrl(item) {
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
  }

  function isVideoMediaItem(item, post) {
    const mediaType = String(item?.type || item?.media_type || item?.content_type || "").toLowerCase();
    const mimeType = String(item?.mime_type || item?.mime || "").toLowerCase();

    return Boolean(
      item?.is_video ||
        item?.video_url ||
        mediaType.includes("video") ||
        mimeType.includes("video") ||
        post?.is_video,
    );
  }

  function getPostMediaItems(post) {
    const mediaItems = Array.isArray(post.media_items)
      ? post.media_items
          .map((item) => ({
            isVideo: isVideoMediaItem(item, post),
            url: safeUrl(getMediaItemUrl(item)),
          }))
          .filter((item) => item.url)
      : [];

    if (mediaItems.length > 0) {
      return mediaItems;
    }

    return safeUrl(post.image_url)
      ? [{ isVideo: Boolean(post.is_video), url: safeUrl(post.image_url) }]
      : [];
  }

  function postHasMedia(post) {
    return getPostMediaItems(post).length > 0;
  }

  function createVideoOverlayElement() {
    const overlay = document.createElement("div");
    overlay.className = "profeedwp-feed-post-video-overlay";
    overlay.style.cssText =
      "position:absolute;top:50%;left:50%;transform:translate(-50%,-50%);background-color:rgba(0,0,0,.6);border-radius:50%;padding:10px;display:flex;align-items:center;justify-content:center;color:white;pointer-events:none;z-index:1;";
    const icon = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    icon.setAttribute("class", "profeedwp-feed-post-play-icon");
    icon.setAttribute("viewBox", "0 0 24 24");
    icon.setAttribute("fill", "currentColor");
    icon.setAttribute("width", "30");
    icon.setAttribute("height", "30");
    icon.setAttribute("style", "margin-left:2px;");
    const path = document.createElementNS("http://www.w3.org/2000/svg", "path");
    path.setAttribute("d", "M8 5v14l11-7z");
    icon.appendChild(path);
    overlay.appendChild(icon);

    return overlay;
  }

  function createMediaImageElement(mediaItem) {
    const mediaEl = document.createElement("div");
    mediaEl.className = "profeedwp-feed-post-media-item";

    const image = document.createElement("img");
    image.src = mediaItem.url;
    image.alt = "LinkedIn post";
    image.draggable = false;
    image.loading = "lazy";
    mediaEl.appendChild(image);

    if (mediaItem.isVideo) {
      mediaEl.appendChild(createVideoOverlayElement());
    }

    return mediaEl;
  }

  function createMediaCarouselArrow(direction) {
    const arrow = document.createElement("span");
    arrow.className = `profeedwp-feed-post-media-arrow profeedwp-feed-post-media-arrow--${direction}`;
    arrow.setAttribute("aria-label", direction === "previous" ? "Previous image" : "Next image");
    arrow.setAttribute("role", "button");
    arrow.setAttribute("tabindex", "0");

    return arrow;
  }

  function initPostMediaCarousel(carousel, track, count, previousArrow, nextArrow, total) {
    if (interactionCleanups.has(carousel)) return;
    carousel.setAttribute("data-profeedwp-media-enhanced", "true");
    let currentIndex = 0;

    const getSlideWidth = () => {
      return Math.max(1, carousel.getBoundingClientRect().width);
    };

    const setTranslate = (value, animated = false) => {
      track.style.transition = animated ? "transform 220ms ease" : "none";
      track.style.transform = `translate3d(${value}px, 0, 0)`;
    };

    const updateCount = () => {
      count.textContent = `${currentIndex + 1}/${total}`;
      previousArrow.setAttribute("aria-disabled", currentIndex === 0 ? "true" : "false");
      nextArrow.setAttribute("aria-disabled", currentIndex === total - 1 ? "true" : "false");
    };

    const snapToIndex = (index, animated = true) => {
      currentIndex = Math.max(0, Math.min(index, total - 1));
      setTranslate(-currentIndex * getSlideWidth(), animated);
      updateCount();
    };

    const stopArrowEvent = (event) => {
      event.preventDefault();
      event.stopPropagation();
    };

    const isPrimaryPointer = (event) => {
      return event.pointerType !== "mouse" || event.button === 0;
    };

    const handleArrowAction = (event, direction) => {
      stopArrowEvent(event);
      snapToIndex(currentIndex + direction);
    };

    const handleArrowPointerDown = (event) => {
      if (!isPrimaryPointer(event)) return;
      stopArrowEvent(event);
    };

    const handleArrowPointerUp = (event, direction) => {
      if (!isPrimaryPointer(event)) return;
      handleArrowAction(event, direction);
    };

    listen(carousel, carousel, "dragstart", (event) => event.preventDefault());
    listen(carousel, previousArrow, "pointerdown", handleArrowPointerDown, true);
    listen(carousel, nextArrow, "pointerdown", handleArrowPointerDown, true);
    listen(carousel, previousArrow, "pointerup", (event) =>
      handleArrowPointerUp(event, -1),
    );
    listen(carousel, nextArrow, "pointerup", (event) =>
      handleArrowPointerUp(event, 1),
    );
    listen(carousel, previousArrow, "click", stopArrowEvent, true);
    listen(carousel, nextArrow, "click", stopArrowEvent, true);
    listen(carousel, previousArrow, "keydown", (event) => {
      if (event.key === "Enter" || event.key === " ") {
        handleArrowAction(event, -1);
      }
    });
    listen(carousel, nextArrow, "keydown", (event) => {
      if (event.key === "Enter" || event.key === " ") {
        handleArrowAction(event, 1);
      }
    });
    listen(carousel, window, "resize", () => snapToIndex(currentIndex, false));
    snapToIndex(0, false);
  }

  function createPostMediaElement(mediaItems) {
    const imageWrap = document.createElement("div");
    imageWrap.className = "profeedwp-feed-post-image";

    if (mediaItems.length > 1) {
      imageWrap.classList.add("profeedwp-feed-post-image--carousel");

      const carousel = document.createElement("div");
      carousel.className = "profeedwp-feed-post-media-carousel";

      const track = document.createElement("div");
      track.className = "profeedwp-feed-post-media-track";

      mediaItems.forEach((mediaItem) => {
        const mediaEl = createMediaImageElement(mediaItem);
        track.appendChild(mediaEl);
      });

      carousel.appendChild(track);
      imageWrap.appendChild(carousel);

      const count = document.createElement("span");
      count.className = "profeedwp-feed-post-media-count";
      count.textContent = `1/${mediaItems.length}`;
      imageWrap.appendChild(count);

      const previousArrow = createMediaCarouselArrow("previous");
      const nextArrow = createMediaCarouselArrow("next");
      imageWrap.appendChild(previousArrow);
      imageWrap.appendChild(nextArrow);

      return imageWrap;
    }

    imageWrap.appendChild(createMediaImageElement(mediaItems[0]));

    return imageWrap;
  }

  function suppressDraggedPostLink(linkEl) {
    if (interactionCleanups.has(linkEl)) return;
    let pointerStartX = 0;
    let pointerStartY = 0;
    let hasDraggedMedia = false;

    listen(linkEl, linkEl,
      "pointerdown",
      (event) => {
        if (!event.target.closest(".profeedwp-feed-post-media-carousel")) {
          return;
        }

        pointerStartX = event.clientX;
        pointerStartY = event.clientY;
        hasDraggedMedia = false;
      },
      true,
    );

    listen(linkEl, linkEl,
      "pointermove",
      (event) => {
        if (!event.target.closest(".profeedwp-feed-post-media-carousel")) {
          return;
        }

        const deltaX = Math.abs(event.clientX - pointerStartX);
        const deltaY = Math.abs(event.clientY - pointerStartY);
        if (deltaX > 8 && deltaX > deltaY) {
          hasDraggedMedia = true;
        }
      },
      true,
    );

    listen(linkEl, linkEl,
      "pointerup",
      () => {
        if (!hasDraggedMedia) {
          return;
        }

        window.setTimeout(() => {
          hasDraggedMedia = false;
        }, 250);
      },
      true,
    );

    listen(linkEl, linkEl,
      "click",
      (event) => {
        if (!hasDraggedMedia) {
          return;
        }

        event.preventDefault();
        event.stopPropagation();
        hasDraggedMedia = false;
      },
      true,
    );
  }

  function getPostAuthorName(post) {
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
  }

  function getAvatarInitials(name) {
    const words = String(name || "")
      .trim()
      .split(/\s+/)
      .filter(Boolean);

    if (!words.length) return "in";

    return words
      .slice(0, 2)
      .map((word) => word.charAt(0).toUpperCase())
      .join("");
  }

  function createSocialHeaderElement(post, showLinkedInLogo) {
    const headerEl = document.createElement("div");
    headerEl.className = "profeedwp-feed-post-social-header";

    const avatarEl = document.createElement("div");
    avatarEl.className = "profeedwp-feed-post-avatar";

    const authorName = getPostAuthorName(post);
    avatarEl.setAttribute("aria-label", authorName || "LinkedIn page");

    const fallbackEl = document.createElement("span");
    fallbackEl.className = "profeedwp-feed-post-avatar-fallback";
    fallbackEl.textContent = getAvatarInitials(authorName);
    avatarEl.appendChild(fallbackEl);

    const avatarUrl = getPostAvatarUrl(post);
    if (avatarUrl) {
      const imageEl = document.createElement("img");
      imageEl.src = avatarUrl;
      imageEl.alt = "";
      imageEl.loading = "lazy";
      avatarEl.appendChild(imageEl);
    }

    headerEl.appendChild(avatarEl);
    if (showLinkedInLogo) headerEl.appendChild(createLinkedInLogo());

    return headerEl;
  }

  function createPostElement(post, options) {
    if (isFlipTheme(options.theme)) return createFlipCard(post, document, clientSettings.flipLabels, options.showLinkedInLogo);
    const postEl = document.createElement("div");
    postEl.className = "profeedwp-feed-post";
    const mediaItems = options.showImages ? getPostMediaItems(post) : [];
    const hasMedia = mediaItems.length > 0;
    if (!hasMedia) postEl.classList.add("profeedwp-feed-post--no-image");

    if (hasMedia) {
      postEl.appendChild(createPostMediaElement(mediaItems));
    }

    const contentEl = document.createElement("div");
    contentEl.className = "profeedwp-feed-post-content";

    if (options.theme === "social") {
      contentEl.appendChild(createSocialHeaderElement(post, options.showLinkedInLogo));
    }

    const showFooterLogo = options.showLinkedInLogo && usesFooterLinkedInLogo(options.theme);
    const bodyEl = options.theme !== "social" && options.showLinkedInLogo && !showFooterLogo
      ? document.createElement("div") : contentEl;
    if (bodyEl !== contentEl) bodyEl.className = "profeedwp-feed-post-body";
    if (options.showText && post.text) {
      const textEl = document.createElement("div");
      textEl.className = "profeedwp-feed-post-text";
      appendTruncatedText(textEl, post.text, hasMedia, options);
      bodyEl.appendChild(textEl);
    }
    if (bodyEl !== contentEl) {
      bodyEl.appendChild(createLinkedInLogo());
      contentEl.appendChild(bodyEl);
    }

    const footerEl = showFooterLogo ? document.createElement("div") : contentEl;
    if (showFooterLogo) footerEl.className = "profeedwp-feed-post-footer";
    if (options.showDate || options.showLikeCount || options.showCommentCount) {
      const metaEl = document.createElement("div");
      metaEl.className = "profeedwp-feed-post-meta";

      if (options.showDate && post.date_published) {
        const dateEl = document.createElement("div");
        dateEl.className = "profeedwp-feed-post-date";
        dateEl.dataset.date = post.date_published;
        dateEl.textContent = formatDate(post.date_published);
        metaEl.appendChild(dateEl);
      }

      if (options.showLikeCount) {
        const likesEl = document.createElement("span");
        likesEl.className = "profeedwp-feed-post-likes";
        likesEl.title = "Likes";
        likesEl.appendChild(document.createTextNode("Likes "));
        const countEl = document.createElement("span");
        countEl.className = "profeedwp-count";
        countEl.textContent = post.engagement_likes ?? post.likes ?? "-";
        likesEl.appendChild(countEl);
        metaEl.appendChild(likesEl);
      }

      if (options.showCommentCount) {
        const commentsEl = document.createElement("span");
        commentsEl.className = "profeedwp-feed-post-comments";
        commentsEl.title = "Comments";
        commentsEl.appendChild(document.createTextNode("Comments "));
        const countEl = document.createElement("span");
        countEl.className = "profeedwp-count";
        countEl.textContent =
          post.engagement_comments ?? post.comments_count ?? "-";
        commentsEl.appendChild(countEl);
        metaEl.appendChild(commentsEl);
      }

      footerEl.appendChild(metaEl);
    }
    if (showFooterLogo) {
      footerEl.appendChild(createLinkedInLogo());
      contentEl.appendChild(footerEl);
    }

    postEl.appendChild(contentEl);

    const linkEl = document.createElement("a");
    linkEl.href = safeUrl(post.post_url) || "#";
    linkEl.target = "_blank";
    linkEl.rel = "noopener noreferrer";
    linkEl.className = "profeedwp-feed-post-link";
    linkEl.appendChild(postEl);
    return linkEl;
  }

  function addCarouselArrows(postsEl, swiper) {
    const doc = postsEl.ownerDocument;
    const labels = clientSettings.carouselLabels || {};
    const controls = doc.createElement('div');
    controls.className = 'profeedwp-carousel-arrows';
    function addButton(direction, label, move) {
      const button = doc.createElement('button');
      button.type = 'button';
      button.className = `profeedwp-carousel-arrow profeedwp-carousel-arrow--${direction}`;
      button.setAttribute('aria-label', label);
      listen(postsEl, button, 'click', () => {
        const reducedMotion = doc.defaultView.matchMedia('(prefers-reduced-motion: reduce)').matches;
        move(reducedMotion ? 0 : swiper.params.speed);
      });
      controls.appendChild(button);
      return button;
    }
    const previous = addButton('previous', labels.previous || 'Previous post', speed => swiper.slidePrev(speed));
    const next = addButton('next', labels.next || 'Next post', speed => swiper.slideNext(speed));
    const sync = () => {
      controls.hidden = !!swiper.isLocked;
      previous.disabled = swiper.isBeginning;
      next.disabled = swiper.isEnd;
    };
    swiper.on('progress lock unlock update', sync);
    sync();
    postsEl.after(controls);
    interactionCleanups.get(postsEl).push(() => {
      if (!swiper.destroyed) swiper.off('progress lock unlock update', sync);
      controls.remove();
    });
  }

  function enhancePosts(postsEl, options) {
    if (isFlipTheme(options.theme) && !interactionCleanups.has(postsEl)) {
      interactionCleanups.set(postsEl, [enhanceFlipCards(postsEl, options.theme)]);
    }
    postsEl.querySelectorAll(".profeedwp-feed-post-link").forEach(suppressDraggedPostLink);
    postsEl.querySelectorAll(".profeedwp-feed-post-date[data-date]").forEach((dateEl) => {
      dateEl.textContent = formatDate(dateEl.dataset.date);
    });
    postsEl.querySelectorAll(".profeedwp-feed-post-avatar img").forEach((imageEl) => {
      if (interactionCleanups.has(imageEl)) return;
      const hideBrokenAvatar = () => { imageEl.style.display = "none"; };
      listen(imageEl, imageEl, "error", hideBrokenAvatar);
      if (imageEl.complete && imageEl.naturalWidth === 0) hideBrokenAvatar();
    });
    postsEl.querySelectorAll(".profeedwp-feed-post-image--carousel").forEach((imageWrap) => {
      const carousel = imageWrap.querySelector(".profeedwp-feed-post-media-carousel");
      const track = imageWrap.querySelector(".profeedwp-feed-post-media-track");
      const count = imageWrap.querySelector(".profeedwp-feed-post-media-count");
      const previousArrow = imageWrap.querySelector(".profeedwp-feed-post-media-arrow--previous");
      const nextArrow = imageWrap.querySelector(".profeedwp-feed-post-media-arrow--next");
      if (carousel && track && count && previousArrow && nextArrow) {
        initPostMediaCarousel(carousel, track, count, previousArrow, nextArrow, track.children.length);
      }
    });
    if (options.layout !== "carousel" || postsEl.swiper || !postsEl.querySelector(".swiper-slide")) return;
    postsEl.classList.add("swiper");
    postsEl.classList.toggle("profeedwp-carousel--no-scrollbar", !options.carouselShowScrollbar);
    const swiperOptions = {
      modules: [FreeMode, Scrollbar],
      slidesPerView: "auto",
      spaceBetween: Math.max(0, options.gridGap),
      freeMode: true,
      freeModeSticky: false,
      freeModeMinimumVelocity: 0.02,
      freeModeMomentum: true,
      freeModeMomentumBounce: false,
      allowTouchMove: options.carouselDraggable,
      noSwipingSelector:
        ".profeedwp-feed-post-image--carousel, .profeedwp-feed-post-media-carousel, .profeedwp-feed-post-media-track, .profeedwp-flip-back",
    };
    if (options.theme === "flip") {
      // The image button fills the front; it must still allow a carousel swipe.
      swiperOptions.focusableElements = "input, select, option, textarea, button:not(.profeedwp-flip-open), video, label";
    }
    if (options.carouselShowScrollbar) {
      let scrollbar = postsEl.querySelector(":scope > .swiper-scrollbar");
      if (!scrollbar) {
        scrollbar = document.createElement("div");
        scrollbar.className = "swiper-scrollbar";
        postsEl.appendChild(scrollbar);
      }
      swiperOptions.scrollbar = { el: scrollbar, draggable: true };
    }
    try {
      postsEl.swiper = new Swiper(postsEl, swiperOptions);
      postsEl.style.overflow = options.carouselHideOverflow ? "hidden" : "visible";
    } catch (_error) {
      // Native scrolling still exposes the cached cards if enhancement fails.
      postsEl.classList.remove("swiper-initialized");
      postsEl.style.removeProperty("overflow");
      return;
    }
    if (options.carouselShowArrows) addCarouselArrows(postsEl, postsEl.swiper);
  }

  function initSingleFeed(feed) {
    const loadingEl = feed.querySelector(".profeedwp-feed-loading");
    const postsEl = feed.querySelector(".profeedwp-feed-posts");
    const errorEl = feed.querySelector(".profeedwp-feed-error");
    if (!loadingEl || !postsEl || !errorEl) return;

    feed.setAttribute(INIT_ATTR, "true");

    let apiUrl =
      feed.dataset.apiUrl || clientSettings.feedSmartUrl || fallbackFeedSmartUrl;
    if (/\/company-posts\/?$/.test(apiUrl)) {
      apiUrl = apiUrl.replace(/\/company-posts\/?$/, "/company-posts/smart");
    }

    const options = {
      companyUrl: feed.dataset.companyUrl || "",
      postsToShow: Math.min(
        parseInt(feed.dataset.postsToShow, 10) || 6,
        isPremiumPackage ? 99 : 6,
      ),
      showImages: feed.dataset.showImages !== "false",
      showDate: feed.dataset.showDate !== "false",
      showText: feed.dataset.showText !== "false",
      showLikeCount:
        isPremiumPackage && feed.dataset.showLikeCount === "true",
      showCommentCount:
        isPremiumPackage && feed.dataset.showCommentCount === "true",
      showOnlyWithImages:
        isPremiumPackage && feed.dataset.showOnlyWithImages === "true",
      theme:
        isPremiumPackage || freeThemes.includes(feed.dataset.theme || "default")
          ? feed.dataset.theme || "default"
          : "default",
      textTruncationType: feed.dataset.textTruncationType || "words",
      textTruncationLimit: parseInt(feed.dataset.textTruncationLimit, 10) || 30,
      textTruncationLimitNoImage:
        parseInt(feed.dataset.textTruncationLimitNoImage, 10) || 80,
      layout:
        isPremiumPackage || freeLayouts.includes(feed.dataset.layout || "grid")
          ? feed.dataset.layout || "grid"
          : "grid",
      columns: parseInt(feed.dataset.columns, 10) || 3,
      columnsSm: parseInt(feed.dataset.columnsSm, 10) || 1,
      columnsLg: parseInt(feed.dataset.columnsLg, 10) || 3,
      refreshInterval: isPremiumPackage
        ? Math.max(300, parseInt(feed.dataset.refreshInterval, 10) || 3600)
        : 43200,
      carouselShowScrollbar: feed.dataset.carouselShowScrollbar !== "false",
      carouselShowArrows: isPremiumPackage && feed.dataset.carouselShowArrows === "true",
      carouselDraggable: feed.dataset.carouselDraggable !== "false",
      carouselHideOverflow: feed.dataset.carouselHideOverflow !== "false",
      listMediaLeft: feed.dataset.listMediaLeft === "true",
      listMediaLeftCover: feed.dataset.listMediaLeftCover === "true",
      gridGap: parseInt(feed.dataset.gridGap, 10) || 20,
    };

    options.showLinkedInLogo = shouldShowLinkedInLogo(
      feed.hasAttribute("data-show-linkedin-logo") ? feed.dataset.showLinkedinLogo === "true" : undefined,
      options.theme,
    );
    if (options.theme === "fan") options.layout = "fan";
    if (isFlipTheme(options.theme)) options.listMediaLeft = options.listMediaLeftCover = false;

    if (!isPremiumPackage) {
      themeClasses.forEach((className) => feed.classList.remove(className));
      if (options.theme !== "default") {
        feed.classList.add(`profeedwp-feed--${options.theme}`);
      }
      premiumStyleProperties.forEach((propertyName) => {
        feed.style.removeProperty(propertyName);
      });
    }

    feed.style.setProperty("--columns-sm", options.columnsSm.toString());
    feed.style.setProperty("--columns", options.columns.toString());
    feed.style.setProperty("--columns-lg", options.columnsLg.toString());
    feed.style.setProperty("--lf-grid-gap", `${options.gridGap}px`);
    if (isPremiumPackage) {
      Object.entries(getFontSizeStyles(feed.dataset.fontSize, feed.dataset.fontSizeSlug))
        .forEach(([property, value]) => feed.style.setProperty(property, value));
    }

    const container = feed.querySelector(".profeedwp-feed-container");
    let settled = container?.dataset.profeedwpRendered === "true";
    let freshUntil = Number(container?.dataset.freshUntil) || 0;
    let contentHash = container?.dataset.contentHash || "";
    let retryTimer = null;
    let inFlight = false;
    let disposed = false;
    const freshnessEnabled = clientSettings.serverRenderEnabled !== false;

    function renderPosts(data) {
      let postsToDisplay = data.posts;
      if (isFlipTheme(options.theme)) {
        postsToDisplay = selectFlipPosts(postsToDisplay, options.theme, options.postsToShow);
      } else if (options.showOnlyWithImages) {
        postsToDisplay = postsToDisplay.filter(postHasMedia);
      }
      postsToDisplay = postsToDisplay.slice(0, options.postsToShow);
      // Build first so an invalid response cannot destroy a usable feed.
      const fragment = document.createDocumentFragment();
      const target = options.layout === "carousel" ? document.createElement("div") : fragment;
      if (options.layout === "carousel") {
        target.className = "swiper-wrapper";
        fragment.appendChild(target);
      }
      postsToDisplay.forEach((post) => {
        const card = createPostElement(post, options);
        if (options.layout === "carousel") {
          const slide = document.createElement("div");
          slide.className = "swiper-slide";
          slide.appendChild(card);
          target.appendChild(slide);
        } else {
          target.appendChild(card);
        }
      });

      cleanupInteractions(postsEl);
      postsEl.replaceChildren();
      postsEl.className = "profeedwp-feed-posts";
      postsEl.style.removeProperty("overflow");
      loadingEl.style.display = "none";
      if (!postsToDisplay.length) {
        postsEl.style.display = "none";
        errorEl.style.display = "block";
        const p = errorEl.querySelector("p");
        if (p) p.textContent = isFlipTheme(options.theme) ? "No LinkedIn posts with images found." : "No LinkedIn posts found for this company.";
        return;
      }
      postsEl.classList.add(`profeedwp-feed-${options.layout}`);
      if (options.layout === "list" && options.listMediaLeft) {
        postsEl.classList.add("profeedwp-feed-list--media-left");
        if (options.listMediaLeftCover) postsEl.classList.add("profeedwp-feed-list--media-left-cover");
      }
      postsEl.appendChild(fragment);
      postsEl.style.display = "";
      errorEl.style.display = "none";
      enhancePosts(postsEl, options);
    }

    async function fetchPosts(followup = false) {
      if (disposed || inFlight) return;
      inFlight = true;
      try {
        const url = buildFeedRequestUrl(apiUrl, {
          company_url: options.companyUrl,
          page_size: options.postsToShow,
        });
        const result = await requestFeed(url);
        if (disposed) return;
        if (!settled || result.hash !== contentHash) renderPosts(result.data);
        settled = true;
        freshUntil = Number(result.freshUntil) || 0;
        contentHash = result.hash;
        if (container) {
          container.dataset.profeedwpRendered = "true";
          container.dataset.cachedAt = result.cachedAt;
          container.dataset.freshUntil = result.freshUntil;
          container.dataset.contentHash = contentHash;
        }
        if (!followup && !retryTimer && ["QUEUED", "LOCKED"].includes(result.refresh)) {
          retryTimer = window.setTimeout(() => {
            retryTimer = null;
            fetchPosts(true);
          }, 30000);
        }
      } catch (error) {
        if (disposed || settled) return;
        loadingEl.style.display = "none";
        postsEl.style.display = "none";
        errorEl.style.display = "block";
        const p = errorEl.querySelector("p");
        if (p) p.textContent = getPublicFeedErrorMessage(error);
      } finally {
        inFlight = false;
      }
    }

    if (settled) enhancePosts(postsEl, options);
    const checkFreshness = () => {
      if (!freshnessEnabled || !settled || freshUntil <= Date.now() / 1000) fetchPosts();
    };
    checkFreshness();
    const interval = window.setInterval(checkFreshness, options.refreshInterval * 1000);
    lifecycles.set(feed, () => {
      disposed = true;
      window.clearInterval(interval);
      window.clearTimeout(retryTimer);
      cleanupInteractions(postsEl);
      feed.removeAttribute(INIT_ATTR);
    });
  }

  initAllFeeds();

  const observer = new MutationObserver((mutations) => {
    for (const mutation of mutations) {
      if (mutation.type !== "childList" || !mutation.addedNodes?.length) continue;
      mutation.addedNodes.forEach((node) => {
        if (!(node instanceof HTMLElement)) return;
        if (node.matches?.(".profeedwp-feed")) {
          initAllFeeds(node.parentElement || document);
        } else if (node.querySelectorAll?.(".profeedwp-feed").length) {
          initAllFeeds(node);
        }
      });
    }
    lifecycles.forEach((cleanup, feed) => {
      if (!feed.isConnected) {
        cleanup();
        lifecycles.delete(feed);
      }
    });
  });

  try {
    observer.observe(document.body, { childList: true, subtree: true });
  } catch (_error) {
    // MutationObserver can fail if document.body is unavailable.
  }
}

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", initializeProfeed, { once: true });
} else {
  initializeProfeed();
}
