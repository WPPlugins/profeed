<?php
/** Shared font-size normalization for saved blocks and shortcodes. */
if (!defined('ABSPATH')) {
	exit;
}

function profeedwp_font_size_styles($value, $slug = '')
{
	$size = is_scalar($value) && !is_bool($value) ? trim((string) $value) : '';
	if (preg_match('/^(?:\d+(?:\.\d+)?|\.\d+)$/', $size)) {
		$size .= 'px';
	}
	if (!preg_match('/^(?:\d+(?:\.\d+)?|\.\d+)(?:px|em|rem|vw|vh|vmin|vmax|%)$/i', $size) &&
		!preg_match('~^(?:clamp|min|max|calc|var)\([a-z0-9\s.,%+*/()_-]+\)$~i', $size)) {
		$size = '';
	}
	if (is_string($slug) && preg_match('/^[a-z0-9_-]+$/i', $slug)) {
		$size = 'var(--wp--preset--font-size--' . $slug . ', ' . ($size !== '' ? $size : '0.95rem') . ')';
	}
	return $size !== '' ? array_fill_keys(array('--lf-font-size-base', '--lf-font-size-text-with-image', '--lf-font-size-text-no-image'), $size) : array();
}
