=== ProFeedWP – LinkedIn Page Feed Block & Shortcode ===
Contributors: accomplicehq
Tags: linkedin, linkedin feed, linkedin posts, linkedin company, company feed
Requires at least: 5.8
Tested up to: 7.2
Requires PHP: 7.0
Stable tag: 1.7.0
License: GPLv2 or later
License URI: https://www.gnu.org/licenses/gpl-2.0.html

Embed a LinkedIn Company or Showcase Page feed in WordPress with a Gutenberg block or shortcode.

== Description ==

Use ProFeedWP to display your company's latest LinkedIn posts on your WordPress site. Paste the URL of a public LinkedIn Company or Showcase Page into the ProFeed block, then choose a grid or list layout. In Elementor, Divi, or the Classic Editor, add the feed with a shortcode. You do not need to set up a LinkedIn API app.

Feeds are cached locally for faster loading and better reliability.

Follow the [step-by-step guide to embedding a LinkedIn company feed in WordPress](https://profeedwp.com/resources/linkedin-feed-wordpress-without-api-key/).

See a live demo at [profeedwp.com/demo](https://profeedwp.com/demo/).

= Features =

- One LinkedIn Company or Showcase feed with up to 5 posts on new Free sites
- SEO-friendly feeds with posts built into your page
- Responsive Gutenberg block
- Shortcode support for Classic Editor and popular page builders
- Grid and list layouts
- Default, Minimal, Barebone, and Social themes
- Basic styling controls for images, dates, text, columns, and image aspect ratio
- Automatic feed refresh about every 12 hours
- Local feed caching through WordPress transients

= Performance & Privacy =

Feed requests go through WordPress and are cached with transients, so repeated page views can use local feed data while it is fresh. When fresh data is needed, WordPress contacts the ProFeedWP API with the configured LinkedIn Page URL and basic plugin/install metadata. Full external service details are listed below.

= ProFeed Pro =

The free ProFeed plugin is fully usable as a LinkedIn feed block and shortcode. Need more layouts, multiple feeds, faster refreshes, advanced styling, or agency workflows? ProFeed Pro adds more themes, custom colors, font sizing, border radius, spacing controls, and priority support.

View [Pro features](https://profeedwp.com/pricing/).

= Source Code =

The readable source for generated block assets is included in the `src/` directory. Build output in `build/` is generated with `npm run build` using `@wordpress/scripts`.

Swiper is bundled locally from the GPL-compatible npm package declared in `package.json`. Package source is available at https://www.npmjs.com/package/swiper.

== Installation ==

1. In WordPress, go to Plugins > Add New Plugin, search for ProFeedWP, and install and activate it. If you downloaded the ZIP, use Upload Plugin.
2. Edit the page where the feed should appear and insert the ProFeed block. Paste your public LinkedIn Company or Showcase Page URL into the block settings.
3. If you use a page builder or the Classic Editor, use the `[profeedwp]` shortcode with your Page URL as shown below.
4. Preview your feed and publish or update the page.

== Shortcode Usage ==

Use `[profeedwp]` when Gutenberg is unavailable or disabled. The shortcode works in the Classic Editor, Elementor, Divi, Avada, widgets, and templates that render WordPress shortcodes.

Full shortcode guide: [Use ProFeedWP with a shortcode](https://profeedwp.com/docs/use-profeedwp-with-a-shortcode/).

Basic example: [profeedwp company_url="https://www.linkedin.com/company/example/"]

Showcase example: [profeedwp company_url="https://www.linkedin.com/showcase/example-showcase/"]

Custom grid example: [profeedwp company_url="https://www.linkedin.com/company/example/" posts="5" theme="minimal" columns="3"]

List example: [profeedwp company_url="https://www.linkedin.com/company/example/" posts="5" layout="list" list_media_left="true"]

== Screenshots ==

1. Configure ProFeed inside the WordPress block editor.
2. Preview and adjust feed settings from the editor sidebar.
3. Display LinkedIn posts in a responsive masonry-style feed.
4. Add a LinkedIn feed section to a homepage or landing page.

== Frequently Asked Questions ==

= Do I need a LinkedIn API key? =

No. The plugin retrieves public LinkedIn Page posts via the ProFeedWP external service and does not require you to configure LinkedIn API credentials.

= Does ProFeedWP work with Elementor, Divi, Avada, and Classic Editor? =

Yes. ProFeed includes a Gutenberg block and the `[profeedwp]` shortcode. The shortcode can be used in the Classic Editor, Avada, widgets, templates, and page builder modules that render WordPress shortcodes, including Elementor and Divi shortcode or text modules.

= Can I show LinkedIn Showcase Pages? =

Yes. ProFeed accepts full public LinkedIn Company and Showcase Page URLs.

= Can I show LinkedIn School Pages? =

Not yet. ProFeed currently supports public LinkedIn Company and Showcase Page URLs.

= Does it work with personal LinkedIn profiles? =

No. ProFeed is designed for public LinkedIn Company and Showcase Pages, not personal LinkedIn profile feeds.

= Can I display multiple feeds on one site? =

The free plugin is designed for one LinkedIn Page feed per site. If you need to manage multiple feeds or larger client and team setups, ProFeed Pro is the better fit.

= Does it slow down my website? =

Feed requests go through the local WordPress REST proxy and are cached with WordPress transients. Repeated page views can use cached feed data, so visitors are not repeatedly waiting on LinkedIn or the ProFeedWP API for every page load.

= Does the plugin cache feed responses locally? =

Yes. Feed requests are proxied through WordPress and cached with transients. Repeated requests can be served from the local cache while stale entries refresh in the background.

= What data is sent to ProFeedWP? =

When a feed loads or an administrator refreshes it, ProFeed sends the configured LinkedIn Page URL, site URL, generated install ID, plugin version, requested page and page size options, requested engagement/comment options, and optional Freemius install/license identifiers when available. No LinkedIn API key is required from the site owner.

= What happens if LinkedIn is temporarily unavailable? =

If fresh data cannot be retrieved, ProFeed uses the local cache when available and shows a clear unavailable or no-posts message when no usable feed data is available. Temporary LinkedIn or API issues normally resolve when the cache refreshes again.

= Can I customize the design? =

Yes. The free plugin includes basic styling controls for grid/list layouts, themes, columns, images, dates, text, and image aspect ratio. ProFeed Pro adds more themes, custom colors, font sizing, border radius, spacing controls, and advanced layout options.

= What is included in the free version vs Pro? =

New Free sites can show up to 5 posts from one LinkedIn Company or Showcase Page. Sites that fetched a feed before this change keep their original 6-post limit. ProFeed Pro supports up to 99 posts per feed, plus more themes, multiple feeds, faster refreshes, agency use, advanced styling, and priority support.

View [Pro features](https://profeedwp.com/pricing/).

= Are ProFeedWP feeds SEO-friendly? =

Yes. When cached posts are available, ProFeedWP includes them in your page’s HTML when it loads. Search engines can read the content without waiting for JavaScript. This works with both the block and shortcode.

== External Services ==

ProFeed connects to external services to retrieve and display public posts from LinkedIn Company and Showcase Pages.

= ProFeedWP API =

ProFeed contacts `https://api.profeedwp.com` when a block, shortcode, or administrator-triggered refresh requests feed data. It sends the configured LinkedIn Page URL, site URL, generated install ID, plugin version, page/page size options, requested engagement/comment options, and optional Freemius install/license identifiers when available. Responses are cached locally in WordPress transients.

Privacy policy: https://profeedwp.com/privacy-policy/

Terms: https://profeedwp.com/terms-and-conditions/

= LinkedIn public pages =

When additional public media information is needed, ProFeed may request public LinkedIn post or media URLs from `https://www.linkedin.com/` and `https://media.licdn.com/`. These requests send the public URL being resolved and a standard HTTP user agent.

Privacy policy: https://www.linkedin.com/legal/privacy-policy

Terms: https://www.linkedin.com/legal/user-agreement

= Freemius =

The bundled Freemius SDK connects to `https://freemius.com/` for optional account connection, software updates, license/account handling, opt-in flows, and related administrative actions. Freemius handles the site, user, plugin, license, and account information needed for those actions.

Privacy policy: https://freemius.com/privacy/

Terms: https://freemius.com/terms/

== Blocks ==

- profeedwp/profeedwp

== Changelog ==

= 1.7.0 =
- New blocks start with the Social theme, compact cards, shorter excerpts and responsive columns.
- Pro carousels support arrows, dots or no navigation. Card design controls live in the WordPress Styles tab.
- Improve card heights, image placement, text wrapping and footer alignment in the editor and on published pages.
- New Free sites can show up to five posts per feed. Sites that already fetched a feed keep their original six-post limit. Pro supports up to 99 posts per feed.

= 1.6.22 =
* Add Dutch, French, German, Italian, Spanish, and Swedish translations and expand translation coverage in the editor and feeds.

= 1.6.21 =

- Preview Pro themes in the Free block editor without changing your active theme.
- Add optional navigation arrows to the Pro Carousel layout.

= 1.6.20 =

- Fix the Settings page Force Refresh button and restore its authenticated refresh handler.
- Let manual refresh revalidate all cached variants of a LinkedIn Page, including older cache entries, while keeping posts visible.
- Prevent stalled background jobs from holding worker locks, retain retry backoff after failures, and refresh the WordPress cache even during an upstream refresh cooldown.

= 1.6.19 =

- Add a Show LinkedIn Logo block toggle and show_linkedin_logo shortcode option in Free and Pro, preserving existing theme defaults.
- Place enabled logos at the bottom right, opposite the date, in Default, Barebone, Gallery, and Vibrant.
- Recover stale feeds when background refreshes cannot run, with improved refresh locking and retry backoff while keeping cached posts visible.

= 1.6.18 =

- Fix inspector font sizes across all themes, including Default, Fan, and Flip.
- Preserve CSS units and responsive theme presets when saving and reopening blocks.
- Apply saved typography to cached and browser-rendered feeds, including existing blocks, and honor shortcode font sizes.

= 1.6.17 =

- Add Portrait (4:5) to the block and shortcode image aspect-ratio choices in Free and Pro.
- Add Pro-only Fan and Flip themes with image fronts, full-text backs, and LinkedIn links.
- Fan shows up to six cards, with a curved desktop fan and a swipeable row on narrow screens.
- Flip supports grid, list, carousel, and masonry, with hover, touch, and keyboard controls.
- Keep cached content readable without JavaScript and respect reduced motion.
- Verified compatibility with WordPress 7.1.4.

= 1.6.16 =

- Fix excessive minimum card heights in the default theme when list layout uses an image aspect ratio.
- Clarify shortcode options for horizontal lists and desktop column counts.

= 1.6.15 =

- Display cached feed posts in the initial page HTML without waiting for an API request.
- Keep existing posts visible during background refreshes and temporary feed errors.
- Add a setting to restore browser loading without changing existing blocks or cached feeds.
- Verified compatibility with WordPress 7.1.3.

= 1.6.14 =

- Fixed a block recovery prompt when inserting the included LinkedIn feed patterns.
- Updated WordPress compatibility information to 7.1.2.

= 1.6.13 =

- Updated supported LinkedIn Page types: Company and Showcase Pages remain supported, while School Pages are not supported yet.
- Improved guidance when entering LinkedIn Page URLs.

= 1.6.12 =

- Improved LinkedIn Page URL compatibility.
- Improved page-name display in the editor and frontend.

= 1.6.11 =

- Verified compatibility with WordPress 7.1.

= 1.6.10 =

- Fixed local REST requests on WordPress installs in a subdirectory.
- Fixed incorrect slideshows appearing on some shared-link posts.

= 1.6.9 =

- Updated the default ProFeedWP API endpoint to the branded `api.profeedwp.com` domain.

= 1.6.8 =

- Updated the free feature set to one feed, up to 6 posts, grid/list layouts, four themes, image aspect ratio, block and shortcode support, and automatic refresh about every 12 hours.
- Refined Pro upgrade messaging for layouts, multiple feeds, faster refreshes, advanced styling, and agency use.

= 1.6.7 =

- Added modest Pro feature links in the settings page and block editor for free installs.
- Improved WordPress.org title and search metadata.

= 1.6.6 =

- Improved manual refresh compatibility for WordPress.org review.
- Expanded external service disclosure for public package review.
- Simplified shortcode examples that depend on optional engagement fields.

= 1.6.5 =

- Updated public package metadata and external service disclosure for WordPress.org review.
- Standardized local feed cache timing for all installs.
- Replaced the shortcode guide URL with the public documentation page.

= 1.6.4 =

- Prepared the free package for WordPress.org review.
- Improved package compatibility checks, admin refresh handling, and public release metadata.

= 1.6.3 =

- Improved feed loading by serving the last cached feed immediately while stale cache refreshes in the background.
- Kept existing cached feed content available after manual refreshes so visitors do not wait for upstream refresh work.

= 1.6.2 =

- Improved admin refresh handling so refresh cooldown responses show a clear wait message.
- Kept the existing feed visible when refresh cooldown or temporary feed errors occur.
- Improved post media rendering for LinkedIn posts with multiple images.

= 1.6.0 =

- Added shortcode support for Classic Editor, Avada, widgets, and templates that run `do_shortcode`.
- Improved shortcode asset loading so frontend styles and scripts are available when no Gutenberg block is present.
- Added block compatibility for older saved content.

= 1.5.0 =

- Added the Social block style.
- Added support for backend-provided company avatars and media items.

= 1.4.25 =

- Updated free package metadata for WordPress.org compatibility.

= 1.4.24 =

- Improved LinkedIn company URL normalization in the local REST proxy.

= 1.4.23 =

- Improved compatibility for stored account data during package updates.

= 1.4.22 =

- Improved compatibility for existing account data during package updates.

= 1.4.21 =

- Improved LinkedIn URL handling, local feed caching, settings permissions, bundled assets, and external service disclosure.

= 1.3.7 =

- Security update.

== Upgrade Notice ==

= 1.7.0 =
Adds more compact defaults for new blocks, carousel navigation options and layout fixes. New Free sites can show up to five posts per feed. Existing sites that already fetched a feed keep their original six-post limit.

= 1.6.22 =
Add Dutch, French, German, Italian, Spanish, and Swedish translations and expand translation coverage in the editor and feeds.

= 1.6.21 =
Adds Pro theme previews in the Free block editor and optional navigation arrows for the Pro Carousel layout.

= 1.6.20 =
Fixes manual refresh and stale feed variants blocked by stalled background jobs. After updating, use Force Refresh once for affected feeds and clear your host page cache.

= 1.6.19 =
Adds LinkedIn logo visibility controls and recovers feeds stalled by unavailable background refreshes. Existing theme defaults are preserved. Clear page and asset caches after updating.

= 1.6.18 =
Fixes font-size controls for all themes. Existing saved feeds pick up their configured size after updating. Clear page and asset caches after updating.

= 1.6.17 =
Adds Pro-only Fan and Flip themes. Select either theme in the block or shortcode. Clear page and asset caches after updating.

= 1.6.16 =

Fixes excessive card heights in the default theme's list layout. For images beside text, use list_media_left="true". Clear page and asset caches after updating.

= 1.6.15 =

Displays cached feeds immediately and keeps posts visible during background refreshes. Existing blocks do not need to be saved again. Clear page and asset caches after updating.

= 1.6.14 =

Fixes block recovery prompts for newly inserted feed patterns and updates WordPress compatibility information to 7.1.2.

= 1.6.13 =

LinkedIn School Pages are temporarily unsupported; Company and Showcase Page feeds continue to work normally.

= 1.6.12 =

Improves LinkedIn Page compatibility and display.

= 1.6.11 =

Verified compatibility with WordPress 7.1.

= 1.6.10 =

Fixes local REST requests on subdirectory installs and incorrect slideshows on some shared-link posts.

= 1.6.9 =

Updates the default ProFeedWP API endpoint to the branded api.profeedwp.com domain.

= 1.6.8 =

Updates the free feature set and Pro upgrade messaging.

= 1.6.7 =

Adds modest Pro feature links and improves WordPress.org title and search metadata.

= 1.6.6 =

Improves manual refresh compatibility and public external service disclosure.

= 1.6.5 =

Updates public package metadata and external service disclosure for WordPress.org review.

= 1.6.4 =

WordPress.org preparation release with cleaner package behavior and public release metadata.

= 1.6.3 =

Serves stale feed cache immediately while refreshing in the background, reducing visitor wait time during cache refreshes.
