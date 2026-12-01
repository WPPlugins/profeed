<?php
if (!defined('ABSPATH')) {
	exit;
}

function profeedwp_get_free_post_limit()
{
	$option = 'profeedwp_free_post_limit';
	$limit = (int) get_option($option, 0);
	if ($limit === 5 || $limit === 6) {
		return $limit;
	}

	// The existing install ID is created when a site first requests a feed.
	$limit = get_option('profeedwp_install_id') ? 6 : 5;
	add_option($option, $limit, '', false);
	return (int) get_option($option, $limit) === 6 ? 6 : 5;
}

function profeedwp_get_post_limit()
{
	return function_exists('profeedwp_is_premium_package') && profeedwp_is_premium_package()
		? 99
		: profeedwp_get_free_post_limit();
}
