<?php
/** Cache-only frontend rendering. Saved block serialization remains unchanged. */
if (!defined('ABSPATH')) {
	exit;
}
require_once __DIR__ . '/flip_cards.php';
require_once __DIR__ . '/typography.php';
require_once __DIR__ . '/post_limit.php';

function profeedwp_server_render_enabled()
{
	return (bool) get_option('profeedwp_server_render_enabled', true);
}

function profeedwp_save_render_settings()
{
	if (!current_user_can(profeedwp_get_admin_capability())) {
		wp_die(esc_html__('Sorry, you are not allowed to access this page.', 'profeed'));
	}
	check_admin_referer('profeedwp_render_settings');
	update_option('profeedwp_server_render_enabled', isset($_POST['profeedwp_server_render_enabled']) ? 1 : 0, false);
	wp_safe_redirect(admin_url('options-general.php?page=profeedwp-admin&settings-updated=true'));
	exit;
}
add_action('admin_post_profeedwp_save_render_settings', 'profeedwp_save_render_settings');

/** Read only the known serialized shell; never rewrite arbitrary builder HTML. */
function profeedwp_render_block($attributes, $content)
{
	return profeedwp_render_cached_feed($content);
}

function profeedwp_feed_render_options($opening_tag)
{
	preg_match_all('/\bdata-([a-z0-9-]+)="([^"]*)"/i', $opening_tag, $matches, PREG_SET_ORDER);
	$settings = array();
	foreach ($matches as $match) {
		$settings[$match[1]] = html_entity_decode($match[2], ENT_QUOTES, 'UTF-8');
	}
	$premium = profeedwp_is_premium_package();
	$defaults = array(
		'company-url' => '', 'posts-to-show' => 6, 'show-images' => 'true', 'show-date' => 'true',
		'show-text' => 'true', 'show-like-count' => 'false', 'show-comment-count' => 'false',
		'show-only-with-images' => 'false', 'theme' => 'default', 'layout' => 'grid',
		'text-truncation-type' => 'words', 'text-truncation-limit' => 30, 'text-truncation-limit-no-image' => 80,
		'list-media-left' => 'false', 'list-media-left-cover' => 'false', 'compact-cards' => 'false',
		'font-size' => '', 'font-size-slug' => '',
	);
	$settings = array_merge($defaults, $settings);
	foreach (array('show-images', 'show-date', 'show-text') as $key) {
		$settings[$key] = $settings[$key] !== 'false';
	}
	foreach (array('show-like-count', 'show-comment-count', 'show-only-with-images') as $key) {
		$settings[$key] = $premium && $settings[$key] === 'true';
	}
	foreach (array('list-media-left', 'list-media-left-cover', 'compact-cards') as $key) {
		$settings[$key] = $settings[$key] === 'true';
	}
	foreach (array('posts-to-show' => 6, 'text-truncation-limit' => 30, 'text-truncation-limit-no-image' => 80) as $key => $default) {
		$settings[$key] = (int) $settings[$key] ?: $default;
	}
	$settings['posts-to-show'] = max(1, min($settings['posts-to-show'], profeedwp_get_post_limit()));
	if (!$premium && !in_array($settings['layout'], array('grid', 'list'), true)) {
		$settings['layout'] = 'grid';
	}
	if (!$premium && !in_array($settings['theme'], array('default', 'minimal', 'barebone', 'social'), true)) {
		$settings['theme'] = 'default';
	}
	$settings['show-linkedin-logo'] = profeedwp_should_show_linkedin_logo(
		isset($settings['show-linkedin-logo']) ? $settings['show-linkedin-logo'] === 'true' : null,
		$settings['theme']
	);
	if ($settings['theme'] === 'fan') { $settings['layout'] = 'fan'; }
	if (profeedwp_is_flip_theme($settings['theme'])) { $settings['list-media-left'] = false; $settings['list-media-left-cover'] = false; }
	return $settings;
}

/** Mirror the frontend's column repair and Free restrictions in runtime HTML only. */
function profeedwp_feed_runtime_wrapper($tag, $options)
{
	$premium = profeedwp_is_premium_package();
	$font_styles = $premium ? profeedwp_font_size_styles($options['font-size'], $options['font-size-slug']) : array();
	$tag = preg_replace_callback('/(\sstyle=")([^"]*)(")/', function ($match) use ($premium, $font_styles) {
		$style = preg_replace('/(--columns(?:-sm|-lg)?:\s*)([0-9]+)px\b/', '$1$2', $match[2]);
		if (!$premium) {
			$properties = array_filter(explode(';', $style), function ($property) {
				return !preg_match('/^\s*--lf-(?:background-color|text-color|hover-background-color|hover-text-color|border-radius|image-border-radius|custom-border-width|font-size-base|font-size-text-with-image|font-size-text-no-image)\s*:/', $property);
			});
			$style = implode(';', $properties);
		}
		foreach ($font_styles as $property => $value) {
			$style = preg_replace('/(?:^|;)\s*' . preg_quote($property, '/') . '\s*:[^;]*(?=;|$)/', '', $style);
			$style = rtrim($style, ';') . ';' . $property . ':' . $value;
		}
		return $match[1] . $style . $match[3];
	}, $tag);
	if ($premium) {
		return $tag;
	}
	return preg_replace_callback('/(\sclass=")([^"]*)(")/', function ($match) use ($options) {
		$classes = preg_replace('/(^|\s+)profeedwp-feed--(?:dark|corporate|vibrant|gallery|modern|linkedin|fan|flip)(?=\s|$)/', '$1', $match[2]);
		if ($options['theme'] !== 'default' && !in_array('profeedwp-feed--' . $options['theme'], preg_split('/\s+/', $classes), true)) {
			$classes .= ' profeedwp-feed--' . $options['theme'];
		}
		return $match[1] . $classes . $match[3];
	}, $tag);
}

function profeedwp_render_cached_feed($content)
{
	if (!profeedwp_server_render_enabled() || profeedwp_cache_ttl_seconds() <= 0 || !is_string($content)) {
		return $content;
	}
	// The entire inner shell must match our published block/shortcode format.
	$pattern = '~\A(\s*<div\b(?:[^>"\']|"[^"]*"|\'[^\']*\')*>)(<div class="profeedwp-feed-container"><div class="profeedwp-feed-loading"><div class="profeedwp-feed-spinner"></div><p>[^<]*</p></div><div class="profeedwp-feed-error" style="display:\s*none;?"><p>[^<]*</p></div><div class="profeedwp-feed-posts" style="display:\s*none;?"></div></div>)(</div>\s*)\z~s';
	if (!preg_match($pattern, $content, $parts) || !preg_match('/\sclass="([^"]*)"/', $parts[1], $classes) || !in_array('profeedwp-feed', preg_split('/\s+/', $classes[1]), true)) {
		return $content;
	}
	$options = profeedwp_feed_render_options($parts[1]);
	if (!empty($options['api-url']) && !in_array(rtrim($options['api-url'], '/'), array(rtrim(rest_url('profeedwp/v1/linkedin/company-posts/smart'), '/'), rtrim(rest_url('profeedwp/v1/linkedin/company-posts'), '/')), true)) {
		return $content;
	}
	$request = new WP_REST_Request('GET');
	$request->set_param('company_url', $options['company-url']);
	$request->set_param('page_size', $options['posts-to-show']);
	$normalized = profeedwp_normalize_feed_request($request);
	if (is_wp_error($normalized)) {
		return $content;
	}
	$endpoint = 'linkedin/plugin/v1/company-posts/smart';
	$query = $normalized['query'];
	$key = profeedwp_cache_key($endpoint, $query);
	$entry = profeedwp_cache_get_entry($key);
	if (!$entry || !profeedwp_is_renderable_feed_data($entry['data'])) {
		return $content;
	}
	if (!$entry['is_fresh']) {
		profeedwp_schedule_feed_cache_refresh($key, $endpoint, $query, $query['company_url']);
	}
	$posts = $entry['data']['posts'];
	if (profeedwp_is_flip_theme($options['theme'])) {
		$posts = array_values(array_filter($posts, function ($post) { return profeedwp_flip_image($post) !== ''; }));
	} elseif ($options['show-only-with-images']) {
		$posts = array_values(array_filter($posts, function ($post) { return count(profeedwp_render_media_items($post)) > 0; }));
	}
	$posts = array_slice($posts, 0, $options['theme'] === 'fan' ? min(6, $options['posts-to-show']) : $options['posts-to-show']);
	$classes = 'profeedwp-feed-posts';
	$cards = '';
	if ($posts) {
		$classes .= ' profeedwp-feed-' . sanitize_html_class($options['layout']);
		if ($options['layout'] === 'list' && $options['list-media-left']) {
			$classes .= ' profeedwp-feed-list--media-left';
			if ($options['list-media-left-cover']) {
				$classes .= ' profeedwp-feed-list--media-left-cover';
			}
		}
		foreach ($posts as $post) {
			$card = profeedwp_render_post($post, $options);
			$cards .= $options['layout'] === 'carousel' ? '<div class="swiper-slide">' . $card . '</div>' : $card;
		}
		if ($options['layout'] === 'carousel') {
			$classes .= ' swiper';
			$cards = '<div class="swiper-wrapper">' . $cards . '</div>';
		}
	}
	$metadata = profeedwp_feed_cache_metadata($entry['data'], $entry);
	$container = '<div class="profeedwp-feed-container" data-profeedwp-rendered="true" data-cached-at="' . esc_attr($metadata['cached_at']) . '" data-fresh-until="' . esc_attr($metadata['fresh_until']) . '" data-content-hash="' . esc_attr($metadata['content_hash']) . '">';
	$container .= '<div class="profeedwp-feed-loading" style="display:none"><div class="profeedwp-feed-spinner"></div><p>' . esc_html__('Loading LinkedIn posts...', 'profeed') . '</p></div>';
	$empty_message = profeedwp_is_flip_theme($options['theme']) ? __('No LinkedIn posts with images found.', 'profeed') : __('No LinkedIn posts found for this company.', 'profeed');
	$container .= '<div class="profeedwp-feed-error" style="display:' . ($posts ? 'none' : 'block') . '"><p>' . esc_html($empty_message) . '</p></div>';
	$container .= '<div class="' . esc_attr($classes) . '"' . ($posts ? '' : ' style="display:none"') . '>' . $cards . '</div></div>';
	return profeedwp_feed_runtime_wrapper($parts[1], $options) . $container . $parts[3];
}

function profeedwp_is_renderable_feed_data($data)
{
	if (!is_array($data) || empty($data['success']) || !isset($data['posts']) || !is_array($data['posts']) || array_values($data['posts']) !== $data['posts']) {
		return false;
	}
	foreach ($data['posts'] as $post) {
		if (!is_array($post)) {
			return false;
		}
	}
	return true;
}

function profeedwp_render_string($value)
{
	return is_scalar($value) ? (string) $value : '';
}

function profeedwp_render_media_items($post)
{
	$media = array();
	foreach (isset($post['media_items']) && is_array($post['media_items']) ? $post['media_items'] : array() as $item) {
		$url = '';
		if (is_string($item)) {
			$url = trim($item);
		} elseif (is_array($item)) {
			foreach (array('image_url', 'url', 'media_url', 'src', 'thumbnail_url', 'thumbnail', 'preview_url', 'original_url') as $field) {
				if (!empty($item[$field]) && is_string($item[$field])) {
					$url = $item[$field];
					break;
				}
			}
		}
		if ($url && esc_url($url)) {
			$type = is_array($item) ? strtolower(profeedwp_render_string(isset($item['type']) ? $item['type'] : (isset($item['media_type']) ? $item['media_type'] : (isset($item['content_type']) ? $item['content_type'] : '')))) : '';
			$mime = is_array($item) ? strtolower(profeedwp_render_string(isset($item['mime_type']) ? $item['mime_type'] : (isset($item['mime']) ? $item['mime'] : ''))) : '';
			$media[] = array('url' => $url, 'video' => !empty($post['is_video']) || (is_array($item) && (!empty($item['is_video']) || !empty($item['video_url']))) || strpos($type, 'video') !== false || strpos($mime, 'video') !== false);
		}
	}
	if (!$media && !empty($post['image_url']) && is_string($post['image_url']) && esc_url($post['image_url'])) {
		$media[] = array('url' => $post['image_url'], 'video' => !empty($post['is_video']));
	}
	return $media;
}

function profeedwp_render_media($items)
{
	$html = '';
	foreach ($items as $item) {
		$html .= '<div class="profeedwp-feed-post-media-item"><img src="' . esc_url($item['url']) . '" alt="' . esc_attr__('LinkedIn post', 'profeed') . '" draggable="false" loading="lazy">';
		if ($item['video']) {
			$html .= '<div class="profeedwp-feed-post-video-overlay" style="position:absolute;top:50%;left:50%;transform:translate(-50%,-50%);background-color:rgba(0,0,0,.6);border-radius:50%;padding:10px;display:flex;align-items:center;justify-content:center;color:white;pointer-events:none;z-index:1;"><svg class="profeedwp-feed-post-play-icon" viewBox="0 0 24 24" fill="currentColor" width="30" height="30" style="margin-left:2px;"><path d="M8 5v14l11-7z"></path></svg></div>';
		}
		$html .= '</div>';
	}
	if (count($items) <= 1) {
		return '<div class="profeedwp-feed-post-image">' . $html . '</div>';
	}
	$html = '<div class="profeedwp-feed-post-image profeedwp-feed-post-image--carousel"><div class="profeedwp-feed-post-media-carousel"><div class="profeedwp-feed-post-media-track">' . $html . '</div></div><span class="profeedwp-feed-post-media-count">1/' . count($items) . '</span>';
	foreach (array('previous' => esc_attr__('Previous image', 'profeed'), 'next' => esc_attr__('Next image', 'profeed')) as $direction => $label) {
		$html .= '<span class="profeedwp-feed-post-media-arrow profeedwp-feed-post-media-arrow--' . $direction . '" aria-label="' . $label . '" role="button" tabindex="0"></span>';
	}
	return $html . '</div>';
}

function profeedwp_render_post_text($text, $has_media, $options)
{
	$text = preg_replace('/^\s+|\s+$/u', '', profeedwp_render_string($text));
	$limit = $options[$has_media ? 'text-truncation-limit' : 'text-truncation-limit-no-image'];
	if ($options['text-truncation-type'] === 'words' && $options['compact-cards']) {
		preg_match_all('/\S+/u', $text, $words, PREG_OFFSET_CAPTURE);
		if (isset($words[0][$limit])) {
			$text = preg_replace('/\s+$/u', '', substr($text, 0, $words[0][$limit][1])) . '...';
		}
	} elseif ($options['text-truncation-type'] === 'words') {
		$words = explode(' ', $text);
		if (count($words) > $limit) {
			$text = implode(' ', array_slice($words, 0, $limit)) . '...';
		}
	} else {
		// JavaScript substring counts UTF-16 units, rather than UTF-8 bytes.
		$chars = preg_split('//u', $text, -1, PREG_SPLIT_NO_EMPTY);
		$units = 0;
		$prefix = '';
		foreach ($chars ?: array() as $char) {
			$width = strlen($char) === 4 ? 2 : 1;
			if ($units + $width > $limit) {
				$text = $prefix . ($units < $limit ? "\xEF\xBF\xBD" : '') . '...';
				break;
			}
			$prefix .= $char;
			$units += $width;
		}
	}
	$lines = explode("\n", $text);
	if (count($lines) > 1 && trim($lines[0]) !== '') {
		$first = array_shift($lines);
		$rest = trim(implode("\n", $lines));
		return '<span class="profeedwp-first-paragraph">' . esc_html(trim($first)) . '</span>' . ($rest !== '' ? '<br>' . esc_html($rest) : '');
	}
	return esc_html($text);
}

function profeedwp_render_social_header($post, $show_linkedin_logo = true)
{
	$name = '';
	foreach (array('author', 'author_name', 'actor_name', 'person_name', 'profile_name', 'company_name', 'organization_name') as $key) {
		if (!empty($post[$key]) && is_string($post[$key])) {
			$name = trim($post[$key]);
			break;
		}
	}
	foreach (array('company', 'organization', 'author') as $key) {
		if (!$name && isset($post[$key]) && is_array($post[$key])) {
			$name = profeedwp_render_string(isset($post[$key]['name']) ? $post[$key]['name'] : (isset($post[$key]['localizedName']) ? $post[$key]['localizedName'] : ''));
		}
	}
	if (!$name && !empty($post['company_url']) && preg_match('~/(?:company|showcase)/([^/?#]+)~i', profeedwp_render_string($post['company_url']), $match)) {
		$name = trim(str_replace(array('-', '_'), ' ', rawurldecode($match[1])));
	}
	$initials = '';
	foreach (array_slice(preg_split('/\s+/u', trim($name), -1, PREG_SPLIT_NO_EMPTY), 0, 2) as $word) {
		preg_match('/^./u', $word, $first);
		$initials .= isset($first[0]) ? $first[0] : '';
	}
	$initials = $initials ? (function_exists('mb_strtoupper') ? mb_strtoupper($initials, 'UTF-8') : strtoupper($initials)) : 'in';
	$html = '<div class="profeedwp-feed-post-social-header"><div class="profeedwp-feed-post-avatar" aria-label="' . esc_attr($name ?: __('LinkedIn page', 'profeed')) . '"><span class="profeedwp-feed-post-avatar-fallback">' . esc_html($initials) . '</span>';
	if (!empty($post['company_avatar_url']) && esc_url(profeedwp_render_string($post['company_avatar_url']))) {
		$html .= '<img src="' . esc_url($post['company_avatar_url']) . '" alt="" loading="lazy">';
	}
	return $html . '</div>' . ($show_linkedin_logo ? profeedwp_render_linkedin_logo() : '') . '</div>';
}

function profeedwp_render_engagement_icon($type)
{
	$path = $type === 'like'
		? 'M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78Z'
		: 'M5 18.5V22l4.3-3H18a3 3 0 0 0 3-3V6a3 3 0 0 0-3-3H6a3 3 0 0 0-3 3v10a3 3 0 0 0 2 2.5Z';
	return '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="' . $path . '"></path></svg>';
}

function profeedwp_render_post($post, $options)
{
	if (profeedwp_is_flip_theme($options['theme'])) { return profeedwp_render_flip_card($post, $options['show-linkedin-logo']); }
	$media = $options['show-images'] ? profeedwp_render_media_items($post) : array();
	$url = !empty($post['post_url']) ? esc_url(profeedwp_render_string($post['post_url'])) : '';
	$html = '<a href="' . ($url ?: '#') . '" target="_blank" rel="noopener noreferrer" class="profeedwp-feed-post-link"><div class="profeedwp-feed-post' . (!$media ? ' profeedwp-feed-post--no-image' : '') . '">';
	$html .= $media ? profeedwp_render_media($media) : '';
	$html .= '<div class="profeedwp-feed-post-content">';
	if ($options['theme'] === 'social') {
		$html .= profeedwp_render_social_header($post, $options['show-linkedin-logo']);
	}
	$logo_in_footer = $options['show-linkedin-logo'] && profeedwp_uses_footer_linkedin_logo($options['theme']);
	$logo_beside_text = $options['theme'] !== 'social' && $options['show-linkedin-logo'] && !$logo_in_footer;
	if ($logo_beside_text) { $html .= '<div class="profeedwp-feed-post-body">'; }
	if ($options['show-text'] && !empty($post['text'])) {
		$html .= '<div class="profeedwp-feed-post-text">' . profeedwp_render_post_text($post['text'], count($media) > 0, $options) . '</div>';
	}
	if ($logo_beside_text) { $html .= profeedwp_render_linkedin_logo() . '</div>'; }
	if ($logo_in_footer) { $html .= '<div class="profeedwp-feed-post-footer">'; }
	if ($options['show-date'] || $options['show-like-count'] || $options['show-comment-count']) {
		$html .= '<div class="profeedwp-feed-post-meta">';
		if ($options['show-date'] && !empty($post['date_published'])) {
			$date = profeedwp_render_string($post['date_published']);
			$timestamp = strtotime($date);
			$html .= '<div class="profeedwp-feed-post-date" data-date="' . esc_attr($date) . '">' . esc_html($timestamp === false ? __('Invalid date', 'profeed') : wp_date(get_option('date_format'), $timestamp)) . '</div>';
		}
		foreach (array('like' => array('engagement_likes', 'likes', __('Likes', 'profeed')), 'comment' => array('engagement_comments', 'comments_count', __('Comments', 'profeed'))) as $type => $fields) {
			if ($options['show-' . $type . '-count']) {
				$count = isset($post[$fields[0]]) ? $post[$fields[0]] : (isset($post[$fields[1]]) ? $post[$fields[1]] : '-');
				$html .= '<span class="profeedwp-feed-post-' . $type . 's">' . profeedwp_render_engagement_icon($type)
					. '<span class="profeedwp-visually-hidden">' . esc_html($fields[2]) . ' </span>'
					. '<span class="profeedwp-count">' . esc_html(profeedwp_render_string($count)) . '</span></span>';
			}
		}
		$html .= '</div>';
	}
	if ($logo_in_footer) { $html .= profeedwp_render_linkedin_logo() . '</div>'; }
	return $html . '</div></div></a>';
}
