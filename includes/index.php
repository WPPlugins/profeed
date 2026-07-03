<?php
if (!defined('ABSPATH')) {
	exit;
}

// Include all files in this package's includes folder.
$profeedwp_includes_dir = __DIR__;
$profeedwp_include_files = glob($profeedwp_includes_dir . '/*.php');
foreach ($profeedwp_include_files as $profeedwp_include_file) {
	if ($profeedwp_include_file !== $profeedwp_includes_dir . '/index.php') {
		include_once $profeedwp_include_file;
	}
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

<!-- wp:profeedwp/profeedwp {"companyUrl":"https://www.linkedin.com/company/YOUR-COMPANY/","postsToShow":3,"layout":"grid","columns":2,"theme":"barebone","align":"wide"} /-->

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
<div class="wp-block-group alignwide"><!-- wp:profeedwp/profeedwp {"companyUrl":"https://www.linkedin.com/company/YOUR-COMPANY/","postsToShow":3,"layout":"grid","theme":"minimal","align":"wide"} /--></div>
<!-- /wp:group --></section>
<!-- /wp:group -->',
		));
	}
});
