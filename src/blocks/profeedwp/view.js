import Swiper from "swiper";
import { FreeMode, Scrollbar } from "swiper/modules";

document.addEventListener("DOMContentLoaded", function () {
  const INIT_ATTR = "data-profeedwp-initialized";
  const clientSettings = window.profeedwpSettings || {};
  const isPremiumPackage = !!clientSettings.isPremiumPackage;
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
      finalText = `${cleanText.substring(0, limit)}...`;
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
    return post.company_avatar_url || "";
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

    carousel.addEventListener("dragstart", (event) => event.preventDefault());
    previousArrow.addEventListener("pointerdown", handleArrowPointerDown, true);
    nextArrow.addEventListener("pointerdown", handleArrowPointerDown, true);
    previousArrow.addEventListener("pointerup", (event) =>
      handleArrowPointerUp(event, -1),
    );
    nextArrow.addEventListener("pointerup", (event) =>
      handleArrowPointerUp(event, 1),
    );
    previousArrow.addEventListener("click", stopArrowEvent, true);
    nextArrow.addEventListener("click", stopArrowEvent, true);
    previousArrow.addEventListener("keydown", (event) => {
      if (event.key === "Enter" || event.key === " ") {
        handleArrowAction(event, -1);
      }
    });
    nextArrow.addEventListener("keydown", (event) => {
      if (event.key === "Enter" || event.key === " ") {
        handleArrowAction(event, 1);
      }
    });
    window.addEventListener("resize", () => snapToIndex(currentIndex, false));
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

      initPostMediaCarousel(
        carousel,
        track,
        count,
        previousArrow,
        nextArrow,
        mediaItems.length,
      );

      return imageWrap;
    }

    imageWrap.appendChild(createMediaImageElement(mediaItems[0]));

    return imageWrap;
  }

  function suppressDraggedPostLink(linkEl) {
    let pointerStartX = 0;
    let pointerStartY = 0;
    let hasDraggedMedia = false;

    linkEl.addEventListener(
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

    linkEl.addEventListener(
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

    linkEl.addEventListener(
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

    linkEl.addEventListener(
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

    const companyPath = String(post.company_url || "")
      .split("/company/")
      .pop()
      ?.split(/[/?#]/)[0];

    if (!companyPath) {
      return "";
    }

    try {
      return decodeURIComponent(companyPath).replace(/[-_]+/g, " ").trim();
    } catch {
      return companyPath.replace(/[-_]+/g, " ").trim();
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

  function createLinkedInLogoElement() {
    const icon = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    icon.setAttribute("class", "profeedwp-feed-linkedin-logo");
    icon.setAttribute("viewBox", "0 0 24 24");
    icon.setAttribute("aria-label", "LinkedIn");
    icon.setAttribute("role", "img");
    icon.setAttribute("focusable", "false");

    const path = document.createElementNS("http://www.w3.org/2000/svg", "path");
    path.setAttribute("fill", "currentColor");
    path.setAttribute(
      "d",
      "M22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.225 0zM7.114 20.452H3.559V9h3.555v11.452zM5.337 7.433a2.062 2.062 0 1 1 0-4.124 2.062 2.062 0 0 1 0 4.124zM20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286z",
    );
    icon.appendChild(path);

    return icon;
  }

  function createSocialHeaderElement(post) {
    const headerEl = document.createElement("div");
    headerEl.className = "profeedwp-feed-post-social-header";

    const avatarEl = document.createElement("div");
    avatarEl.className = "profeedwp-feed-post-avatar";

    const authorName = getPostAuthorName(post);
    avatarEl.setAttribute("aria-label", authorName || "LinkedIn company");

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
      imageEl.addEventListener("error", () => {
        imageEl.style.display = "none";
      });
      avatarEl.appendChild(imageEl);
    }

    headerEl.appendChild(avatarEl);
    headerEl.appendChild(createLinkedInLogoElement());

    return headerEl;
  }

  function createPostElement(post, options) {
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
      contentEl.appendChild(createSocialHeaderElement(post));
    }

    if (options.showText && post.text) {
      const textEl = document.createElement("div");
      textEl.className = "profeedwp-feed-post-text";
      appendTruncatedText(textEl, post.text, hasMedia, options);
      contentEl.appendChild(textEl);
    }

    if (options.showDate || options.showLikeCount || options.showCommentCount) {
      const metaEl = document.createElement("div");
      metaEl.className = "profeedwp-feed-post-meta";

      if (options.showDate && post.date_published) {
        const dateEl = document.createElement("div");
        dateEl.className = "profeedwp-feed-post-date";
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

      contentEl.appendChild(metaEl);
    }

    postEl.appendChild(contentEl);

    const linkEl = document.createElement("a");
    linkEl.href = post.post_url || "#";
    linkEl.target = "_blank";
    linkEl.rel = "noopener noreferrer";
    linkEl.className = "profeedwp-feed-post-link";
    linkEl.appendChild(postEl);
    suppressDraggedPostLink(linkEl);
    return linkEl;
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
      carouselDraggable: feed.dataset.carouselDraggable !== "false",
      carouselHideOverflow: feed.dataset.carouselHideOverflow !== "false",
      listMediaLeft: feed.dataset.listMediaLeft === "true",
      listMediaLeftCover: feed.dataset.listMediaLeftCover === "true",
      gridGap: parseInt(feed.dataset.gridGap, 10) || 20,
    };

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

    async function fetchPosts() {
      try {
        const url = buildFeedRequestUrl(apiUrl, {
          company_url: options.companyUrl,
          page_size: options.postsToShow,
        });
        const response = await fetch(url);
        const data = await parseFeedResponse(response);
        if (!data.success || !Array.isArray(data.posts)) {
          throw new Error("Invalid API response format");
        }

        loadingEl.style.display = "none";
        errorEl.style.display = "none";
        postsEl.replaceChildren();
        postsEl.className = `profeedwp-feed-posts profeedwp-feed-${options.layout}`;

        if (options.layout === "list" && options.listMediaLeft) {
          postsEl.classList.add("profeedwp-feed-list--media-left");
          if (options.listMediaLeftCover) {
            postsEl.classList.add("profeedwp-feed-list--media-left-cover");
          }
        }

        if (options.layout === "carousel") {
          postsEl.classList.add("swiper", "profeedwp-carousel--no-scrollbar");
          postsEl.style.overflow = options.carouselHideOverflow
            ? "hidden"
            : "visible";
          const wrapper = document.createElement("div");
          wrapper.className = "swiper-wrapper";
          postsEl.appendChild(wrapper);
        }

        let postsToDisplay = data.posts;
        if (options.showOnlyWithImages) {
          postsToDisplay = postsToDisplay.filter((post) => postHasMedia(post));
        }
        postsToDisplay = postsToDisplay.slice(0, options.postsToShow);

        if (!postsToDisplay.length) {
          postsEl.style.display = "none";
          errorEl.style.display = "block";
          const p = errorEl.querySelector("p");
          if (p) p.textContent = "No LinkedIn posts found for this company.";
          return;
        }

        postsToDisplay.forEach((post) => {
          const postEl = createPostElement(post, options);
          if (options.layout === "carousel") {
            const slideEl = document.createElement("div");
            slideEl.className = "swiper-slide";
            slideEl.appendChild(postEl);
            postsEl.querySelector(".swiper-wrapper").appendChild(slideEl);
          } else {
            postsEl.appendChild(postEl);
          }
        });

        postsEl.style.display = "";

        if (options.layout === "carousel") {
          if (postsEl.swiper) postsEl.swiper.destroy(true, true);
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
              ".profeedwp-feed-post-image--carousel, .profeedwp-feed-post-media-carousel, .profeedwp-feed-post-media-track",
          };

          if (options.carouselShowScrollbar) {
            const scrollbarEl = document.createElement("div");
            scrollbarEl.className = "swiper-scrollbar";
            postsEl.appendChild(scrollbarEl);
            swiperOptions.scrollbar = {
              el: ".swiper-scrollbar",
              draggable: true,
            };
          }

          postsEl.swiper = new Swiper(postsEl, swiperOptions);
        }
      } catch (error) {
        loadingEl.style.display = "none";
        postsEl.style.display = "none";
        errorEl.style.display = "block";
        const p = errorEl.querySelector("p");
        if (p) p.textContent = getPublicFeedErrorMessage(error);
      }
    }

    fetchPosts();
    if (options.refreshInterval > 0) {
      setInterval(fetchPosts, options.refreshInterval * 1000);
    }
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
  });

  try {
    observer.observe(document.body, { childList: true, subtree: true });
  } catch (_error) {
    // MutationObserver can fail if document.body is unavailable.
  }
});
