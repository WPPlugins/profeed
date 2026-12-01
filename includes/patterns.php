<?php
/** Built-in pattern markup. */
if (!defined('ABSPATH')) {
	exit;
}

/**
 * Serialize the grid feed presets used by the two bundled patterns.
 * Keep this markup in sync with src/blocks/profeedwp/save.js; test:patterns
 * compares both package modes against WordPress's block serializer.
 * This is deliberately limited to the built-in presets, not a general renderer.
 */
function profeedwp_pattern_feed($theme, $columns = null)
{
	$attributes = array(
		'companyUrl' => 'https://www.linkedin.com/company/YOUR-COMPANY/',
		'postsToShow' => 3,
		'layout' => 'grid',
		'theme' => $theme,
		'align' => 'wide',
	);
	if (null !== $columns) {
		$attributes['columns'] = $columns;
		$attributes['columnsMode'] = 'manual';
	}
	$metadata = json_decode(file_get_contents(dirname(__DIR__) . '/src/blocks/profeedwp/block.json'), true);
	$defaults = array();
	foreach ($metadata['attributes'] as $name => $schema) {
		if (array_key_exists('default', $schema)) {
			$defaults[$name] = $schema['default'];
		}
	}
	$feed = array_merge($defaults, $attributes);
	$is_premium = profeedwp_is_premium_package();
	$data = array(
		'company-url' => $feed['companyUrl'],
		'posts-to-show' => $feed['postsToShow'],
		'show-images' => $feed['showImages'],
		'show-date' => $feed['showDate'],
		'show-text' => $feed['showText'],
		'show-linkedin-logo' => true,
		'show-like-count' => $is_premium && $feed['showLikeCount'],
		'show-comment-count' => $is_premium && $feed['showCommentCount'],
		'show-only-with-images' => $is_premium && $feed['showOnlyWithImages'],
		'text-truncation-type' => $feed['textTruncationType'],
		'text-truncation-limit' => $feed['textTruncationLimit'],
		'text-truncation-limit-no-image' => $feed['textTruncationLimitNoImage'],
		'layout' => $feed['layout'],
		'compact-cards' => 'true',
		'columns-mode' => 'responsive' === $feed['columnsMode'] ? 'responsive' : null,
		'columns' => $feed['columns'],
		'columns-sm' => $feed['columnsSm'],
		'columns-lg' => $feed['columnsLg'],
		'refresh-interval' => $is_premium ? max(300, $feed['refreshInterval']) : 43200,
		'theme' => $feed['theme'],
		'custom-card-background-color' => '',
		'custom-card-background-gradient' => '',
		'custom-text-color' => '',
		'custom-hover-background-color' => '',
		'custom-hover-text-color' => '',
		'custom-border-radius' => '',
		'image-aspect-ratio' => $feed['imageAspectRatio'],
		'font-size' => '',
		'font-size-slug' => '',
		'grid-gap' => $feed['gridGap'],
		'carousel-show-scrollbar' => $is_premium && $feed['carouselShowScrollbar'],
		'carousel-draggable' => $is_premium && $feed['carouselDraggable'],
		'carousel-hide-overflow' => $is_premium && $feed['carouselHideOverflow'],
		'list-media-left' => $feed['listMediaLeft'],
		'list-media-left-cover' => $feed['listMediaLeftCover'],
	);
	$html = '<div class="wp-block-profeedwp-profeedwp alignwide profeedwp-feed profeedwp-feed--' . esc_attr($theme) . '"';
	foreach ($data as $name => $value) {
		if (null === $value) {
			continue;
		}
		$value = is_bool($value) ? ($value ? 'true' : 'false') : $value;
		$html .= ' data-' . $name . '="' . esc_attr($value) . '"';
	}
	$style = '--columns-sm:' . $feed['columnsSm'] . ';--columns:' . $feed['columns'] . ';--columns-lg:' . $feed['columnsLg'] . ';--lf-grid-gap:' . $feed['gridGap'] . 'px';
	if ($feed['imageAspectRatio'] && 'auto' !== $feed['imageAspectRatio']) {
		$style .= ';--lf-aspect-ratio:' . $feed['imageAspectRatio'];
	}
	$html .= ' style="' . esc_attr($style) . '">';
	// These strings must match save.js exactly, including the trailing error-text space.
	$html .= '<div class="profeedwp-feed-container"><div class="profeedwp-feed-loading"><div class="profeedwp-feed-spinner"></div><p>Loading LinkedIn posts...</p></div><div class="profeedwp-feed-error" style="display:none"><p>Oops! Something went wrong while fetching our awesome LinkedIn posts. Mind giving it another try? </p></div><div class="profeedwp-feed-posts" style="display:none"></div></div></div>';
	return get_comment_delimited_block_content('profeedwp/profeedwp', $attributes, $html);
}

/** Register ProFeedWP block pattern category and patterns */
add_action('init', function () {
	if (function_exists('register_block_pattern_category')) {
		register_block_pattern_category('profeedwp', array(
			'label' => __('ProFeedWP', 'profeed'),
		));
	}

	if (function_exists('register_block_pattern')) {
		register_block_pattern('profeedwp/sidebar', array(
			'title' => __('Sidebar - LinkedIn Feed', 'profeed'),
			'categories' => array('profeedwp'),
			'description' => __('A sidebar section with heading, intro, ProFeedWP grid feed, and a follow button.', 'profeed'),
			'content' => '<!-- wp:group {"tagName":"section","style":{"spacing":{"blockGap":"var:preset|spacing|10","padding":{"top":"var:preset|spacing|40","bottom":"var:preset|spacing|40","left":"var:preset|spacing|20","right":"var:preset|spacing|20"}}},"backgroundColor":"lighter-grey","layout":{"type":"constrained","contentSize":"","justifyContent":"left"}} -->
<section class="wp-block-group has-lighter-grey-background-color has-background" style="padding-top:var(--wp--preset--spacing--40);padding-right:var(--wp--preset--spacing--20);padding-bottom:var(--wp--preset--spacing--40);padding-left:var(--wp--preset--spacing--20)"><!-- wp:heading {"fontSize":"x-large"} -->
<h2 class="wp-block-heading has-x-large-font-size">' . esc_html__('From our LinkedIn', 'profeed') . '</h2>
<!-- /wp:heading -->

<!-- wp:paragraph {"fontSize":"small"} -->
<p class="has-small-font-size">' . esc_html__('Stay up to date with product news, tips, and behind-the-scenes. Follow us on LinkedIn to see what we are shipping and learning.', 'profeed') . '</p>
<!-- /wp:paragraph -->

' . profeedwp_pattern_feed('barebone', 2) . '

<!-- wp:buttons {"style":{"spacing":{"margin":{"top":"var:preset|spacing|20"}}}} -->
<div class="wp-block-buttons" style="margin-top:var(--wp--preset--spacing--20)"><!-- wp:button {"className":"is-style-icon-right is-style-fill"} -->
<div class="wp-block-button is-style-icon-right is-style-fill"><a class="wp-block-button__link wp-element-button" href="https://www.linkedin.com/company/YOUR-COMPANY/" target="_blank" rel="noreferrer noopener">' . esc_html__('Follow us on LinkedIn', 'profeed') . '</a></div>
<!-- /wp:button --></div>
<!-- /wp:buttons --></section>
<!-- /wp:group -->',
		));

		register_block_pattern('profeedwp/trust-row', array(
			'title' => __('Trust Row - LinkedIn Feed', 'profeed'),
			'categories' => array('profeedwp'),
			'description' => __('A two-column intro with CTA and a wide ProFeedWP grid below.', 'profeed'),
			'content' => '<!-- wp:group {"tagName":"section","style":{"spacing":{"blockGap":"var:preset|spacing|50","padding":{"top":"var:preset|spacing|50","bottom":"var:preset|spacing|50","left":"var:preset|spacing|40","right":"var:preset|spacing|40"}}},"backgroundColor":"lighter-grey","layout":{"type":"constrained"}} -->
<section class="wp-block-group has-lighter-grey-background-color has-background" style="padding-top:var(--wp--preset--spacing--50);padding-right:var(--wp--preset--spacing--40);padding-bottom:var(--wp--preset--spacing--50);padding-left:var(--wp--preset--spacing--40)"><!-- wp:columns {"align":"wide","className":"is-style-large-gap","style":{"spacing":{"blockGap":{"left":"var:preset|spacing|50"}}}} -->
<div class="wp-block-columns alignwide is-style-large-gap"><!-- wp:column {"width":"50%"} -->
<div class="wp-block-column" style="flex-basis:50%"><!-- wp:heading {"fontSize":"x-large"} -->
<h2 class="wp-block-heading has-x-large-font-size">' . esc_html__('From our LinkedIn', 'profeed') . '</h2>
<!-- /wp:heading --></div>
<!-- /wp:column -->

<!-- wp:column {"width":"50%"} -->
<div class="wp-block-column" style="flex-basis:50%"><!-- wp:paragraph -->
<p>' . esc_html__('Stay up to date with product news, tips, and behind-the-scenes. Follow us on LinkedIn to see what we are shipping and learning.', 'profeed') . '</p>
<!-- /wp:paragraph -->

<!-- wp:buttons {"style":{"spacing":{"margin":{"top":"var:preset|spacing|20"}}}} -->
<div class="wp-block-buttons" style="margin-top:var(--wp--preset--spacing--20)"><!-- wp:button {"className":"is-style-icon-right is-style-fill"} -->
<div class="wp-block-button is-style-icon-right is-style-fill"><a class="wp-block-button__link wp-element-button" href="https://www.linkedin.com/company/YOUR-COMPANY/" target="_blank" rel="noreferrer noopener">' . esc_html__('Follow us on LinkedIn', 'profeed') . '</a></div>
<!-- /wp:button --></div>
<!-- /wp:buttons --></div>
<!-- /wp:column --></div>
<!-- /wp:columns -->

<!-- wp:group {"align":"wide","layout":{"type":"constrained"}} -->
<div class="wp-block-group alignwide">' . profeedwp_pattern_feed('minimal') . '</div>
<!-- /wp:group --></section>
<!-- /wp:group -->',
		));
	}
});
