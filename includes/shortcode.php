<?php
/**
 * ProFeedWP shortcode support.
 *
 * @package profeedwp
 */

if (!defined('ABSPATH')) {
	exit;
}
require_once __DIR__ . '/typography.php';
require_once __DIR__ . '/post_limit.php';

if (!function_exists('profeedwp_register_frontend_assets')) {
	function profeedwp_register_frontend_assets()
	{
		$block_dir = PROFEEDWP_PLUGIN_PATH . 'build/blocks/profeedwp/';
		$block_url = PROFEEDWP_PLUGIN_URL . 'build/blocks/profeedwp/';

		$style_path = $block_dir . 'style-index.css';
		if (!wp_style_is('profeedwp-profeedwp-style', 'registered') && file_exists($style_path)) {
			wp_register_style(
				'profeedwp-profeedwp-style',
				$block_url . 'style-index.css',
				array(),
				(string) filemtime($style_path)
			);

			if (file_exists($block_dir . 'style-index-rtl.css')) {
				wp_style_add_data('profeedwp-profeedwp-style', 'rtl', 'replace');
			}
		}

		$view_style_path = $block_dir . 'view.css';
		if (!wp_style_is('profeedwp-profeedwp-view-style', 'registered') && file_exists($view_style_path)) {
			wp_register_style(
				'profeedwp-profeedwp-view-style',
				$block_url . 'view.css',
				array(),
				(string) filemtime($view_style_path)
			);

			if (file_exists($block_dir . 'view-rtl.css')) {
				wp_style_add_data('profeedwp-profeedwp-view-style', 'rtl', 'replace');
			}
		}

		$view_script_path = $block_dir . 'view.js';
		$view_asset_path = $block_dir . 'view.asset.php';
		$view_asset = file_exists($view_asset_path) ? include $view_asset_path : array(
			'dependencies' => array(),
			'version' => file_exists($view_script_path) ? (string) filemtime($view_script_path) : PROFEEDWP_VERSION,
		);
		$view_dependencies = isset($view_asset['dependencies']) && is_array($view_asset['dependencies']) ? $view_asset['dependencies'] : array();

		if (!in_array('profeedwp-settings', $view_dependencies, true)) {
			$view_dependencies[] = 'profeedwp-settings';
		}

		if (!wp_script_is('profeedwp-profeedwp-view-script', 'registered') && file_exists($view_script_path)) {
			wp_register_script(
				'profeedwp-profeedwp-view-script',
				$block_url . 'view.js',
				$view_dependencies,
				isset($view_asset['version']) ? $view_asset['version'] : PROFEEDWP_VERSION,
				true
			);
		}
	}
}

if (!function_exists('profeedwp_enqueue_frontend_assets')) {
	function profeedwp_enqueue_frontend_assets()
	{
		static $did_enqueue = false;

		if ($did_enqueue) {
			return;
		}

		profeedwp_register_frontend_assets();
		profeedwp_enqueue_client_settings();

		wp_enqueue_style('profeedwp-profeedwp-style');
		wp_enqueue_style('profeedwp-profeedwp-view-style');
		wp_enqueue_script('profeedwp-profeedwp-view-script');

		$did_enqueue = true;
	}
}

add_action('wp_enqueue_scripts', 'profeedwp_register_frontend_assets', 1);

if (!function_exists('profeedwp_shortcode_has_shortcode')) {
	function profeedwp_shortcode_has_shortcode($content)
	{
		return is_string($content) && has_shortcode($content, 'profeedwp');
	}
}

if (!function_exists('profeedwp_enqueue_shortcode_assets_when_detected')) {
	function profeedwp_enqueue_shortcode_assets_when_detected()
	{
		if (!is_singular()) {
			return;
		}

		$post = get_post();
		if (!$post || !profeedwp_shortcode_has_shortcode($post->post_content)) {
			return;
		}

		profeedwp_enqueue_frontend_assets();
	}
}

add_action('wp_enqueue_scripts', 'profeedwp_enqueue_shortcode_assets_when_detected', 20);

if (!function_exists('profeedwp_print_late_shortcode_styles')) {
	function profeedwp_print_late_shortcode_styles()
	{
		$handles = array('profeedwp-profeedwp-style', 'profeedwp-profeedwp-view-style');
		$late_handles = array();

		foreach ($handles as $handle) {
			if (wp_style_is($handle, 'enqueued') && !wp_style_is($handle, 'done')) {
				$late_handles[] = $handle;
			}
		}

		if (!empty($late_handles)) {
			wp_print_styles($late_handles);
		}
	}
}

add_action('wp_footer', 'profeedwp_print_late_shortcode_styles', 1);

if (!function_exists('profeedwp_shortcode_bool')) {
	function profeedwp_shortcode_bool($value, $default = false)
	{
		if (is_bool($value)) {
			return $value;
		}

		if ($value === null || $value === '') {
			return (bool) $default;
		}

		return in_array(strtolower((string) $value), array('1', 'true', 'yes', 'on'), true);
	}
}

if (!function_exists('profeedwp_shortcode_int')) {
	function profeedwp_shortcode_int($value, $default, $min = null, $max = null)
	{
		$value = is_numeric($value) ? (int) $value : (int) $default;

		if ($min !== null) {
			$value = max((int) $min, $value);
		}

		if ($max !== null) {
			$value = min((int) $max, $value);
		}

		return $value;
	}
}

if (!function_exists('profeedwp_shortcode_string')) {
	function profeedwp_shortcode_string($value, $default = '')
	{
		if ($value === null || $value === '') {
			return $default;
		}

		return sanitize_text_field(wp_unslash((string) $value));
	}
}

if (!function_exists('profeedwp_shortcode_get_alias')) {
	function profeedwp_shortcode_get_alias($atts, $keys, $default = null)
	{
		foreach ($keys as $key) {
			if (array_key_exists($key, $atts) && $atts[$key] !== '') {
				return $atts[$key];
			}
		}

		return $default;
	}
}

if (!function_exists('profeedwp_shortcode_bool_attr')) {
	function profeedwp_shortcode_bool_attr($value)
	{
		return $value ? 'true' : 'false';
	}
}

if (!function_exists('profeedwp_shortcode_normalize_atts')) {
	function profeedwp_shortcode_normalize_atts($atts)
	{
		$atts = shortcode_atts(array(
			'company_url' => '',
			'company' => '',
			'url' => '',
			'posts' => '',
			'posts_to_show' => '',
			'layout' => 'grid',
			'theme' => 'default',
			'columns' => 3,
			'columns_sm' => 1,
			'columns_lg' => 3,
			'show_images' => true,
			'images' => '',
			'show_date' => true,
			'date' => '',
			'show_text' => true,
			'show_linkedin_logo' => '',
			'text' => '',
			'show_only_with_images' => false,
			'only_images' => '',
			'text_truncation_type' => 'words',
			'text_truncation_limit' => 30,
			'text_limit' => '',
			'text_truncation_limit_no_image' => 80,
			'text_limit_no_image' => '',
			'refresh_interval' => 3600,
			'custom_card_background_color' => '',
			'card_background_color' => '',
			'custom_card_background_gradient' => '',
			'card_background_gradient' => '',
			'custom_text_color' => '',
			'text_color' => '',
			'custom_hover_background_color' => '',
			'hover_background_color' => '',
			'custom_hover_text_color' => '',
			'hover_text_color' => '',
			'custom_border_radius' => '',
			'border_radius' => '',
			'border_width' => '',
			'image_aspect_ratio' => '3/2',
			'grid_gap' => 20,
			'carousel_show_scrollbar' => true,
			'carousel_show_arrows' => false,
			'carousel_navigation' => '',
			'carousel_draggable' => true,
			'carousel_hide_overflow' => true,
			'show_like_count' => false,
			'likes' => '',
			'show_comment_count' => false,
			'comments' => '',
			'list_media_left' => false,
			'list_media_left_cover' => false,
			'custom_font_size' => '',
			'font_size' => '',
			'font_size_slug' => '',
			'align' => '',
			'class' => '',
			'class_name' => '',
		), $atts, 'profeedwp');

		$is_premium_package = function_exists('profeedwp_is_premium_package') && profeedwp_is_premium_package();
		$free_refresh_interval = 43200;
		$allowed_themes = $is_premium_package
			? array('default', 'dark', 'minimal', 'corporate', 'barebone', 'vibrant', 'gallery', 'modern', 'linkedin', 'social', 'fan', 'flip')
			: array('default', 'minimal', 'barebone', 'social');
		$allowed_layouts = $is_premium_package
			? array('grid', 'list', 'carousel', 'masonry')
			: array('grid', 'list');
		$allowed_text_truncation_types = array('words', 'characters');
		$allowed_image_aspect_ratios = array('auto', '1', '4/5', '5/4', '4/3', '16/9', '3/2', '2/1');

		$company_url = profeedwp_shortcode_get_alias($atts, array('company_url', 'company', 'url'), '');
		if (function_exists('profeedwp_normalize_linkedin_company_url')) {
			$company_url = profeedwp_normalize_linkedin_company_url($company_url);
		} else {
			$company_url = sanitize_url($company_url);
		}

		$posts_to_show = profeedwp_shortcode_int(
			profeedwp_shortcode_get_alias($atts, array('posts', 'posts_to_show'), 6),
			6,
			1,
			profeedwp_get_post_limit()
		);
		$layout = profeedwp_shortcode_string($atts['layout'], 'grid');
		if (!in_array($layout, $allowed_layouts, true)) {
			$layout = 'grid';
		}

		$theme = profeedwp_shortcode_string($atts['theme'], 'default');
		if (!in_array($theme, $allowed_themes, true)) {
			$theme = 'default';
		}

		$text_truncation_type = profeedwp_shortcode_string($atts['text_truncation_type'], 'words');
		if (!in_array($text_truncation_type, $allowed_text_truncation_types, true)) {
			$text_truncation_type = 'words';
		}

		$image_aspect_ratio = profeedwp_shortcode_string($atts['image_aspect_ratio'], '3/2');
		if (!in_array($image_aspect_ratio, $allowed_image_aspect_ratios, true)) {
			$image_aspect_ratio = '3/2';
		}

		$normalized = array(
			'company_url' => $company_url,
			'posts_to_show' => $posts_to_show,
			'show_images' => profeedwp_shortcode_bool(profeedwp_shortcode_get_alias($atts, array('images', 'show_images'), true), true),
			'show_date' => profeedwp_shortcode_bool(profeedwp_shortcode_get_alias($atts, array('date', 'show_date'), true), true),
			'show_text' => profeedwp_shortcode_bool(profeedwp_shortcode_get_alias($atts, array('text', 'show_text'), true), true),
			'show_linkedin_logo' => $atts['show_linkedin_logo'] === '' || $atts['show_linkedin_logo'] === null ? null : profeedwp_shortcode_bool($atts['show_linkedin_logo']),
			'show_only_with_images' => $is_premium_package && profeedwp_shortcode_bool(profeedwp_shortcode_get_alias($atts, array('only_images', 'show_only_with_images'), false), false),
			'text_truncation_type' => $text_truncation_type,
			'text_truncation_limit' => profeedwp_shortcode_int(profeedwp_shortcode_get_alias($atts, array('text_limit', 'text_truncation_limit'), 30), 30, 1),
			'text_truncation_limit_no_image' => profeedwp_shortcode_int(profeedwp_shortcode_get_alias($atts, array('text_limit_no_image', 'text_truncation_limit_no_image'), 80), 80, 1),
			'layout' => $layout,
			'columns' => profeedwp_shortcode_int($atts['columns'], 3, 1, 6),
			'columns_sm' => profeedwp_shortcode_int($atts['columns_sm'], 1, 1, 3),
			'columns_lg' => profeedwp_shortcode_int($atts['columns_lg'], 3, 1, 6),
			'refresh_interval' => $is_premium_package ? profeedwp_shortcode_int($atts['refresh_interval'], 3600, 0) : $free_refresh_interval,
			'theme' => $theme,
			'custom_card_background_color' => $is_premium_package ? sanitize_text_field(wp_unslash(profeedwp_shortcode_get_alias($atts, array('card_background_color', 'custom_card_background_color'), ''))) : '',
			'custom_card_background_gradient' => $is_premium_package ? sanitize_text_field(wp_unslash(profeedwp_shortcode_get_alias($atts, array('card_background_gradient', 'custom_card_background_gradient'), ''))) : '',
			'custom_text_color' => $is_premium_package ? sanitize_text_field(wp_unslash(profeedwp_shortcode_get_alias($atts, array('text_color', 'custom_text_color'), ''))) : '',
			'custom_hover_background_color' => $is_premium_package ? sanitize_text_field(wp_unslash(profeedwp_shortcode_get_alias($atts, array('hover_background_color', 'custom_hover_background_color'), ''))) : '',
			'custom_hover_text_color' => $is_premium_package ? sanitize_text_field(wp_unslash(profeedwp_shortcode_get_alias($atts, array('hover_text_color', 'custom_hover_text_color'), ''))) : '',
			'custom_border_radius' => $is_premium_package ? profeedwp_shortcode_get_alias($atts, array('border_radius', 'custom_border_radius'), '') : '',
			'border_width' => $is_premium_package && is_numeric($atts['border_width'])
				? profeedwp_shortcode_int($atts['border_width'], 0, 0, 10) : '',
			'image_aspect_ratio' => $image_aspect_ratio,
			'grid_gap' => $is_premium_package ? profeedwp_shortcode_int($atts['grid_gap'], 20, 0, 60) : 20,
			'carousel_show_scrollbar' => profeedwp_shortcode_bool($atts['carousel_show_scrollbar'], true),
			'carousel_show_arrows' => $is_premium_package && $layout === 'carousel' && $theme !== 'fan' && profeedwp_shortcode_bool($atts['carousel_show_arrows']),
			'carousel_navigation' => $is_premium_package && $layout === 'carousel' && $theme !== 'fan' &&
				in_array($atts['carousel_navigation'], array('dots', 'arrows', 'none'), true) ? $atts['carousel_navigation'] : '',
			'carousel_draggable' => profeedwp_shortcode_bool($atts['carousel_draggable'], true),
			'carousel_hide_overflow' => profeedwp_shortcode_bool($atts['carousel_hide_overflow'], true),
			'show_like_count' => $is_premium_package && profeedwp_shortcode_bool(profeedwp_shortcode_get_alias($atts, array('likes', 'show_like_count'), false), false),
			'show_comment_count' => $is_premium_package && profeedwp_shortcode_bool(profeedwp_shortcode_get_alias($atts, array('comments', 'show_comment_count'), false), false),
			'list_media_left' => profeedwp_shortcode_bool($atts['list_media_left'], false),
			'list_media_left_cover' => profeedwp_shortcode_bool($atts['list_media_left_cover'], false),
			'custom_font_size' => $is_premium_package ? profeedwp_shortcode_get_alias($atts, array('font_size', 'custom_font_size'), '') : '',
			'font_size_slug' => $is_premium_package ? sanitize_html_class($atts['font_size_slug']) : '',
			'align' => sanitize_key($atts['align']),
			'class' => sanitize_html_class(profeedwp_shortcode_get_alias($atts, array('class', 'class_name'), '')),
		);

		$normalized['custom_border_radius'] = is_numeric($normalized['custom_border_radius']) ? max(0, (int) $normalized['custom_border_radius']) : '';
		$normalized['custom_font_size'] = is_numeric($normalized['custom_font_size']) ? max(1, (int) $normalized['custom_font_size']) : '';

		$normalized['refresh_interval'] = $is_premium_package ? max(300, $normalized['refresh_interval']) : $free_refresh_interval;

		return $normalized;
	}
}

if (!function_exists('profeedwp_shortcode_style_attr')) {
	function profeedwp_shortcode_style_attr($atts)
	{
		$styles = array(
			'--columns-sm:' . (int) $atts['columns_sm'],
			'--columns:' . (int) $atts['columns'],
			'--columns-lg:' . (int) $atts['columns_lg'],
			'--lf-grid-gap:' . (int) $atts['grid_gap'] . 'px',
		);

		if ($atts['custom_card_background_color'] !== '') {
			$styles[] = '--lf-background-color:' . $atts['custom_card_background_color'];
		}

		if ($atts['custom_card_background_gradient'] !== '') {
			$styles[] = '--lf-background-color:' . $atts['custom_card_background_gradient'];
		}

		if ($atts['custom_text_color'] !== '') {
			$styles[] = '--lf-text-color:' . $atts['custom_text_color'];
		}

		if ($atts['custom_hover_background_color'] !== '') {
			$styles[] = '--lf-hover-background-color:' . $atts['custom_hover_background_color'];
		}

		if ($atts['custom_hover_text_color'] !== '') {
			$styles[] = '--lf-hover-text-color:' . $atts['custom_hover_text_color'];
		}

		if ($atts['custom_border_radius'] !== '') {
			$styles[] = '--lf-border-radius:' . (int) $atts['custom_border_radius'] . 'px';
			$styles[] = '--lf-image-border-radius:' . (int) $atts['custom_border_radius'] . 'px';
		}

		if ($atts['border_width'] !== '') {
			$styles[] = '--lf-custom-border-width:' . $atts['border_width'] . 'px';
		}

		if ($atts['image_aspect_ratio'] !== '' && $atts['image_aspect_ratio'] !== 'auto') {
			$styles[] = '--lf-aspect-ratio:' . $atts['image_aspect_ratio'];
		}

		foreach (profeedwp_font_size_styles($atts['custom_font_size'], $atts['font_size_slug']) as $property => $value) {
			$styles[] = $property . ':' . $value;
		}

		return safecss_filter_attr(implode(';', $styles));
	}
}

if (!function_exists('profeedwp_render_shortcode')) {
	function profeedwp_render_shortcode($atts)
	{
		$atts = profeedwp_shortcode_normalize_atts((array) $atts);

		if (empty($atts['company_url'])) {
			if (current_user_can(profeedwp_get_admin_capability())) {
				return '<p class="profeedwp-shortcode-error">' . esc_html__('ProFeed shortcode requires a LinkedIn Company or Showcase Page URL. School Pages are not supported yet.', 'profeed') . '</p>';
			}

			return '';
		}

		profeedwp_enqueue_frontend_assets();

		$classes = array('wp-block-profeedwp-profeedwp', 'profeedwp-feed');

		if ($atts['theme'] !== 'default') {
			$classes[] = 'profeedwp-feed--' . sanitize_html_class($atts['theme']);
		}

		if (in_array($atts['align'], array('wide', 'full'), true)) {
			$classes[] = 'align' . $atts['align'];
		}

		if ($atts['class'] !== '') {
			$classes[] = $atts['class'];
		}

		$data_attrs = array(
			'data-api-url' => esc_url(rest_url('profeedwp/v1/linkedin/company-posts/smart')),
			'data-company-url' => esc_url($atts['company_url']),
			'data-posts-to-show' => (int) $atts['posts_to_show'],
			'data-show-images' => profeedwp_shortcode_bool_attr($atts['show_images']),
			'data-show-date' => profeedwp_shortcode_bool_attr($atts['show_date']),
			'data-show-text' => profeedwp_shortcode_bool_attr($atts['show_text']),
			'data-show-like-count' => profeedwp_shortcode_bool_attr($atts['show_like_count']),
			'data-show-comment-count' => profeedwp_shortcode_bool_attr($atts['show_comment_count']),
			'data-show-only-with-images' => profeedwp_shortcode_bool_attr($atts['show_only_with_images']),
			'data-text-truncation-type' => $atts['text_truncation_type'],
			'data-text-truncation-limit' => (int) $atts['text_truncation_limit'],
			'data-text-truncation-limit-no-image' => (int) $atts['text_truncation_limit_no_image'],
			'data-layout' => $atts['layout'],
			'data-columns' => (int) $atts['columns'],
			'data-columns-sm' => (int) $atts['columns_sm'],
			'data-columns-lg' => (int) $atts['columns_lg'],
			'data-refresh-interval' => (int) $atts['refresh_interval'],
			'data-theme' => $atts['theme'],
			'data-custom-card-background-color' => $atts['custom_card_background_color'],
			'data-custom-card-background-gradient' => $atts['custom_card_background_gradient'],
			'data-custom-text-color' => $atts['custom_text_color'],
			'data-custom-hover-background-color' => $atts['custom_hover_background_color'],
			'data-custom-hover-text-color' => $atts['custom_hover_text_color'],
			'data-custom-border-radius' => $atts['custom_border_radius'],
			'data-image-aspect-ratio' => $atts['image_aspect_ratio'],
			'data-font-size' => $atts['custom_font_size'],
			'data-font-size-slug' => $atts['font_size_slug'],
			'data-grid-gap' => (int) $atts['grid_gap'],
			'data-carousel-show-scrollbar' => profeedwp_shortcode_bool_attr($atts['carousel_show_scrollbar']),
			'data-carousel-draggable' => profeedwp_shortcode_bool_attr($atts['carousel_draggable']),
			'data-carousel-hide-overflow' => profeedwp_shortcode_bool_attr($atts['carousel_hide_overflow']),
			'data-list-media-left' => profeedwp_shortcode_bool_attr($atts['list_media_left']),
			'data-list-media-left-cover' => profeedwp_shortcode_bool_attr($atts['list_media_left_cover']),
		);

		if (is_bool($atts['show_linkedin_logo'])) {
			$data_attrs['data-show-linkedin-logo'] = profeedwp_shortcode_bool_attr($atts['show_linkedin_logo']);
		}
		if ($atts['carousel_navigation'] !== '') {
			$data_attrs['data-carousel-navigation'] = $atts['carousel_navigation'];
		} elseif ($atts['carousel_show_arrows']) {
			$data_attrs['data-carousel-show-arrows'] = 'true';
		}
		$attrs_html = '';
		foreach ($data_attrs as $name => $value) {
			$attrs_html .= ' ' . $name . '="' . esc_attr((string) $value) . '"';
		}

		$html = sprintf(
			'<div class="%1$s"%2$s style="%3$s"><div class="profeedwp-feed-container"><div class="profeedwp-feed-loading"><div class="profeedwp-feed-spinner"></div><p>%4$s</p></div><div class="profeedwp-feed-error" style="display:none"><p>%5$s</p></div><div class="profeedwp-feed-posts" style="display:none"></div></div></div>',
			esc_attr(implode(' ', array_filter($classes))),
			$attrs_html,
			esc_attr(profeedwp_shortcode_style_attr($atts)),
			esc_html__('Loading LinkedIn posts...', 'profeed'),
			esc_html__('Oops! Something went wrong while fetching our awesome LinkedIn posts. Mind giving it another try?', 'profeed')
		);
		return profeedwp_render_cached_feed($html);
	}
}

add_shortcode('profeedwp', 'profeedwp_render_shortcode');
