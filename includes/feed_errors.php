<?php
/** Public messages for temporary feed failures. */
if (!defined('ABSPATH')) {
	exit;
}

if (!function_exists('profeedwp_temporary_feed_failure_message')) {
	function profeedwp_temporary_feed_failure_message()
	{
		return __('Temporary failure: we could not refresh your LinkedIn feed. Please try again in a few minutes.', 'profeed');
	}
}

if (!function_exists('profeedwp_public_feed_error_message')) {
	function profeedwp_public_feed_error_message($data, $status = 0)
	{
		$message = is_array($data) && isset($data['message']) && is_string($data['message']) ? trim($data['message']) : '';
		if ((int) $status >= 500 || '' === $message || preg_match('/^[A-Z][A-Z0-9_]+$/', $message)) {
			return profeedwp_temporary_feed_failure_message();
		}
		return $message;
	}
}
