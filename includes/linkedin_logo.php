<?php
/** Shared logo markup and legacy theme defaults. */
if (!defined('ABSPATH')) { exit; }

function profeedwp_should_show_linkedin_logo($value, $theme) {
	return is_bool($value) ? $value : in_array($theme, array('social', 'fan', 'flip'), true);
}

function profeedwp_uses_footer_linkedin_logo($theme) {
	return in_array($theme, array('default', 'barebone', 'gallery', 'vibrant'), true);
}

function profeedwp_render_linkedin_logo() {
	return '<svg class="profeedwp-feed-linkedin-logo" viewBox="0 0 24 24" aria-label="LinkedIn" role="img" focusable="false"><path fill="currentColor" d="M22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.225 0zM7.114 20.452H3.559V9h3.555v11.452zM5.337 7.433a2.062 2.062 0 1 1 0-4.124 2.062 2.062 0 0 1 0 4.124zM20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286z"></path></svg>';
}
