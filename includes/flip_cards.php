<?php
/** Runtime-only Fan/Flip markup; saved block serialization is intentionally unchanged. */
if (!defined('ABSPATH')) { exit; }

function profeedwp_is_flip_theme($theme) {
	return in_array($theme, array('fan', 'flip'), true);
}

function profeedwp_flip_url($value) {
	return is_string($value) && preg_match('~^https?://[^\s]+$~i', $value) && wp_parse_url($value, PHP_URL_HOST)
		? esc_url($value, array('http', 'https')) : '';
}

function profeedwp_flip_image($post) {
	$candidates = array();
	foreach (isset($post['media_items']) && is_array($post['media_items']) ? $post['media_items'] : array() as $item) {
		if (is_string($item)) { $candidates[] = $item; continue; }
		if (!is_array($item)) { continue; }
		foreach (array('image_url', 'thumbnail_url', 'thumbnail', 'preview_url') as $field) {
			if (isset($item[$field])) { $candidates[] = $item[$field]; }
		}
		$type = '';
		foreach (array('type', 'media_type', 'content_type', 'mime_type', 'mime') as $field) {
			if (isset($item[$field]) && is_string($item[$field])) { $type .= ' ' . $item[$field]; }
		}
		$video = !empty($item['is_video']) || !empty($item['video_url']) || stripos($type, 'video') !== false;
		foreach (array('url', 'media_url', 'src', 'original_url') as $field) {
			if (isset($item[$field]) && is_string($item[$field]) && (!$video || preg_match('~\.(?:png|jpe?g|webp|gif|avif)(?:[?#]|$)~i', $item[$field]))) { $candidates[] = $item[$field]; }
		}
	}
	foreach (array('image_url', 'thumbnail_url', 'preview_url') as $field) {
		if (isset($post[$field])) { $candidates[] = $post[$field]; }
	}
	foreach ($candidates as $url) {
		if (profeedwp_flip_url($url) && !preg_match('~\.(?:mp4|webm|mov|m4v|avi|m3u8)(?:[?#]|$)~i', $url)) { return profeedwp_flip_url($url); }
	}
	return '';
}

function profeedwp_render_flip_card($post) {
	$image = profeedwp_flip_image($post);
	$url = profeedwp_flip_url(isset($post['post_url']) ? $post['post_url'] : '');
	$text = preg_replace('/^\s+|\s+$/u', '', profeedwp_render_string(isset($post['text']) ? $post['text'] : ''));
	$path = 'M22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.225 0zM7.114 20.452H3.559V9h3.555v11.452zM5.337 7.433a2.062 2.062 0 1 1 0-4.124 2.062 2.062 0 0 1 0 4.124zM20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286z';
	$html = '<article class="profeedwp-feed-post-link profeedwp-flip-card"><div class="profeedwp-flip-inner"><div class="profeedwp-flip-face profeedwp-flip-front">';
	$html .= '<img class="profeedwp-flip-image" src="' . $image . '" alt="LinkedIn post" loading="lazy" draggable="false">';
	$html .= '<button class="profeedwp-flip-open" type="button" aria-label="' . esc_attr__('Read LinkedIn post', 'profeed') . '" aria-expanded="false"></button></div>';
	$html .= '<div class="profeedwp-flip-face profeedwp-flip-back"><div class="profeedwp-flip-header"><svg class="profeedwp-feed-linkedin-logo" viewBox="0 0 24 24" aria-label="LinkedIn" role="img" focusable="false"><path fill="currentColor" d="' . $path . '"></path></svg>';
	if ($url) {
		$label = esc_attr__('View on LinkedIn', 'profeed');
		$html .= '<a class="profeedwp-flip-link" href="' . $url . '" target="_blank" rel="noopener noreferrer" aria-label="' . $label . '" title="' . $label . '"><svg class="profeedwp-flip-external-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M14 3h7v7M21 3 11 13M10 3H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-5"></path></svg></a>';
	}
	$html .= '</div><div class="profeedwp-flip-text" tabindex="0" role="region" aria-label="' . esc_attr__('LinkedIn post text', 'profeed') . '">' . esc_html($text !== '' ? $text : __('No post text available.', 'profeed')) . '</div></div></div></article>';
	return $html;
}
