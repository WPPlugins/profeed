# ProFeedWP Shortcode Guide

Use the `[profeedwp]` shortcode when the block editor is unavailable, disabled, or not the right fit for the page builder workflow. The shortcode works in the Classic Editor, Avada text/code/shortcode elements, widgets, and templates that run `do_shortcode`.

## Basic Shortcode

The only required attribute is `company_url`.

```text
[profeedwp company_url="https://www.linkedin.com/company/ibm/"]
```

Use a public LinkedIn Company or Showcase Page URL. The plugin normalizes supported LinkedIn Page URLs before loading the feed. LinkedIn School Pages are not supported yet.

```text
[profeedwp company_url="https://www.linkedin.com/showcase/example-showcase/"]
```

## Free Examples

Simple feed:

```text
[profeedwp company_url="https://www.linkedin.com/company/ibm/"]
```

Three-column grid using the Minimal theme:

```text
[profeedwp company_url="https://www.linkedin.com/company/ibm/" posts="5" theme="minimal" columns="3"]
```

Social theme with a widescreen image ratio:

```text
[profeedwp company_url="https://www.linkedin.com/company/ibm/" posts="5" theme="social" image_aspect_ratio="16/9"]
```

Hide images:

```text
[profeedwp company_url="https://www.linkedin.com/company/ibm/" images="false"]
```

Show the LinkedIn logo:

```text
[profeedwp company_url="https://www.linkedin.com/company/ibm/" show_linkedin_logo="true"]
```

Use `show_linkedin_logo="false"` to hide it. When omitted, Social, Fan, and Flip show the logo and other themes hide it. The block editor's **Show LinkedIn Logo** toggle controls the same setting. It is available in Free and Pro and works independently of text visibility.

In Default, Barebone, Gallery, and Vibrant, the logo appears at the bottom right, opposite the date. It stays at the bottom right when the date is hidden. Other themes retain their own logo placement.

List layout:

```text
[profeedwp company_url="https://www.linkedin.com/company/ibm/" posts="5" layout="list" list_media_left="true"]
```

Use `list_media_left="true"` to place images beside the text on screens at least 768px wide. Without this option, list cards stack their images above the text. Cards stack vertically on smaller screens in either case.

For grid, masonry, and carousel layouts, set `columns_lg` to control columns on desktop screens at least 1024px wide. `columns` applies from 768px to 1023px, and `columns_sm` applies below 768px. For example, use `columns="2" columns_lg="2"` for two columns on both tablet and desktop.

## Pro Examples

ProFeed Pro adds additional layouts, more themes, faster refreshes, and advanced styling controls.

Fan theme (up to six cards):

```text
[profeedwp company_url="https://www.linkedin.com/company/ibm/" theme="fan" posts="6"]
```

Fan arranges portrait image cards in an overlapping fan when its container is at least 768px wide. Hover or keyboard focus raises a card; click or tap anywhere on the card to turn it over, then click again to return to the image. The external-link icon opens the LinkedIn post without turning the card over. Narrow containers use a swipeable row. Fan displays at most six cards, even when `posts` is higher, and manages its own layout and image ratio.

Flip theme (regular feed layouts):

```text
[profeedwp company_url="https://www.linkedin.com/company/ibm/" theme="flip" posts="9" layout="grid" columns_lg="3" image_aspect_ratio="4/5"]
```

Flip supports `grid`, `list`, `carousel`, and `masonry` with the normal Pro post count (up to 99). Hover reveals the backside and leaving the card always restores the image. Clicking does not toggle or pin the card open. Keyboard focus also reveals the text; Escape returns to the image. On touchscreens, tap to read and tap outside to return to the image. List displays one column of complete cards; `list_media_left` and `list_media_left_cover` do not apply.

Both themes skip posts without usable images and use only the first image or video thumbnail. The front contains only the image; the back contains full, scrollable post text and a compact header with the LinkedIn logo and an external-link icon. Set `show_linkedin_logo="false"` to hide the logo while keeping the external-link icon. There are no visible action buttons or text links. They always show images and full text, ignoring image/text visibility, truncation, date, engagement, and `only_images` settings. Existing settings are preserved when switching themes. Colors, font size, and corner radius still apply. Filtering happens within the existing fetched response, so fewer cards may appear; no additional pages are requested. Cached content remains readable without JavaScript.

Carousel layout:

```text
[profeedwp company_url="https://www.linkedin.com/company/ibm/" posts="9" layout="carousel" theme="social" columns="3"]
```

Show only posts with images:

```text
[profeedwp company_url="https://www.linkedin.com/company/ibm/" only_images="true"]
```

Custom styling:

```text
[profeedwp company_url="https://www.linkedin.com/company/ibm/" posts="6" theme="modern" columns="3" card_background_color="#ffffff" text_color="#111827" border_radius="12" grid_gap="24" image_aspect_ratio="16/9"]
```

## Refreshing the Feed

The shortcode shares the block's local feed cache and frontend behavior. Cached posts are included in the initial page HTML. Expired cache refreshes in the background while existing posts stay visible; a feed without usable cached data loads through the local REST proxy in the browser. Feed data refreshes automatically when the cache expires.

Server rendering is enabled by default. To restore browser loading, turn off **Show cached feeds immediately** under **Settings → ProFeed**, then clear page and asset caches. Existing shortcodes do not need editing.

In the free plugin, feeds refresh automatically about every 12 hours. ProFeed Pro can use `refresh_interval` to tell the frontend how often to check for fresh data.

```text
[profeedwp company_url="https://www.linkedin.com/company/ibm/" refresh_interval="3600"]
```

Administrators can also refresh a feed from WordPress Admin > Settings > ProFeed.

## Attribute Reference

| Attribute | Alias | Values | Default | Notes |
| --- | --- | --- | --- | --- |
| `company_url` | `company`, `url` | LinkedIn Company or Showcase Page URL | none | Required. School Pages are not supported yet. |
| `posts` | `posts_to_show` | `1` to `99` | Up to `6` | New Free sites can show up to 5 posts. Sites that fetched a feed before the change keep their 6-post limit. Pro supports up to 99. |
| `layout` | none | `grid`, `list`, `carousel`, `masonry` | `grid` | Feed layout. Free supports grid and list. |
| `theme` | none | `default`, `dark`, `minimal`, `corporate`, `barebone`, `vibrant`, `gallery`, `modern`, `linkedin`, `social`, `fan`, `flip` | `default` | Feed theme. Free supports default, minimal, barebone, and social. Fan and Flip require Pro; see their behavior above. |
| `columns` | none | `1` to `6` | `3` | Columns from 768px to 1023px in grid, masonry, and carousel layouts. |
| `columns_sm` | none | `1` to `3` | `1` | Columns below 768px in grid, masonry, and carousel layouts. |
| `columns_lg` | none | `1` to `6` | `3` | Columns at 1024px and wider in grid, masonry, and carousel layouts. Set separately from `columns`. |
| `images` | `show_images` | `true`, `false` | `true` | Show or hide post images. |
| `date` | `show_date` | `true`, `false` | `true` | Show or hide post dates. |
| `text` | `show_text` | `true`, `false` | `true` | Show or hide post text. |
| `show_linkedin_logo` | — | `true`, `false` | Theme default | Show or hide the LinkedIn logo. Defaults to shown in Social, Fan, and Flip, and hidden in other themes. |
| `only_images` | `show_only_with_images` | `true`, `false` | `false` | Pro-only. Only show posts that have media. |
| `text_truncation_type` | none | `words`, `characters` | `words` | How post text should be shortened. |
| `text_limit` | `text_truncation_limit` | Integer, minimum `1` | `30` | Text limit when a post has media, measured using `text_truncation_type`. |
| `text_limit_no_image` | `text_truncation_limit_no_image` | Integer, minimum `1` | `80` | Text limit when a post has no media, measured using `text_truncation_type`. |
| `refresh_interval` | none | Seconds, minimum `300` | `3600` in Pro; `43200` in Free | Pro-only customization of the frontend freshness-check interval. Does not override the shared feed cache lifetime. |
| `show_like_count` | `likes` | `true`, `false` | `false` | Pro-only. Shows like counts when available in the feed response. |
| `show_comment_count` | `comments` | `true`, `false` | `false` | Pro-only. Shows comment counts when available in the feed response. |
| `carousel_show_scrollbar` | none | `true`, `false` | `true` | Pro-only carousel scrollbar option. |
| `carousel_navigation` | none | `dots`, `arrows`, `none` | empty | Chooses navigation for Pro Carousel. When omitted, the legacy arrow setting applies. |
| `carousel_show_arrows` | none | `true`, `false` | `false` | Legacy Pro Carousel arrow setting. Applies when `carousel_navigation` is omitted. |
| `carousel_draggable` | none | `true`, `false` | `true` | Pro-only carousel drag option. |
| `carousel_hide_overflow` | none | `true`, `false` | `true` | Pro-only carousel overflow option. |
| `list_media_left` | none | `true`, `false` | `false` | Places media on the left in list layout from 768px; cards stack below that. |
| `list_media_left_cover` | none | `true`, `false` | `false` | Makes left media cover its side in list layout. Requires `layout="list"` and `list_media_left="true"`. |
| `card_background_color` | `custom_card_background_color` | CSS color | empty | Pro-only card background color. |
| `card_background_gradient` | `custom_card_background_gradient` | CSS gradient | empty | Pro-only card background gradient. Overrides `card_background_color` when both are set. |
| `text_color` | `custom_text_color` | CSS color | empty | Pro-only text color. |
| `hover_background_color` | `custom_hover_background_color` | CSS color | empty | Pro-only hover background color. |
| `hover_text_color` | `custom_hover_text_color` | CSS color | empty | Pro-only hover text color. |
| `border_radius` | `custom_border_radius` | Integer, minimum `0` | empty | Pro-only card and image border radius in pixels. Unset uses theme styling. |
| `border_width` | none | Integer, `0`-`10` | empty | Pro-only card border thickness in pixels. Unset uses theme styling. |
| `font_size` | `custom_font_size` | Integer, minimum `1` | empty | Pro-only base font size in pixels. Unset uses theme styling. |
| `font_size_slug` | none | WordPress font size slug | empty | Pro-only saved data. Does not apply a font size by itself; use `font_size` to set the size. |
| `image_aspect_ratio` | none | `auto`, `1`, `4/5`, `5/4`, `4/3`, `16/9`, `3/2`, `2/1` | `3/2` | Controls image shape. `1` is square; `4/5` is portrait (available in Free and Pro); `auto` omits the shortcode aspect-ratio override. |
| `grid_gap` | none | `0` to `60` | `20` | Pro-only grid gap in pixels. |
| `align` | none | `wide`, `full` | empty | Adds WordPress alignment classes; the surrounding theme/layout must support them. |
| `class` | `class_name` | CSS class | empty | Adds one custom class to the feed wrapper. |

Boolean attributes accept `true`, `false`, `1`, `0`, `yes`, `no`, `on`, and `off`.

Aliases are alternative names for the same setting. Use one name per setting. If both are supplied, the main attribute above takes precedence, except `likes` and `comments`, which take precedence over `show_like_count` and `show_comment_count`.

Use `grid_gap="0"` to remove the space between cards.

## PHP Template Usage

In a PHP template, render the shortcode with `do_shortcode`.

```php
<?php echo do_shortcode('[profeedwp company_url="https://www.linkedin.com/company/ibm/" posts="3"]'); ?>
```

Only use this in templates where shortcodes are expected and where the LinkedIn Page URL is trusted or escaped before being inserted.

## Troubleshooting

If nothing appears, confirm that `company_url` is present and points to a public LinkedIn Company or Showcase Page. LinkedIn School Pages are not supported yet.

If the shortcode appears as plain text, place it in an editor area or builder element that executes WordPress shortcodes. In Avada, use a Text Block, Code Block, or Shortcode element.

If the feed does not update immediately, remember that feed data is cached. Wait for the cache interval or use the settings page refresh action.
