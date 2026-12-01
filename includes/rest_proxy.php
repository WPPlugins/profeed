<?php
// Prevent direct access
if (!defined('ABSPATH')) {
	exit;
}

require_once __DIR__ . '/feed_errors.php';
require_once __DIR__ . '/post_limit.php';

/** ProFeedWP REST proxy to upstream LinkedIn API */

/**
 * Resolve upstream API base URL
 */
if (!function_exists('profeedwp_get_api_base_url')) {
	function profeedwp_get_api_base_url()
	{
		$base = null;
		if (defined('PROFEEDWP_API_BASE')) {
			$base = PROFEEDWP_API_BASE;
		}
		if (!$base) {
			$env = getenv('PROFEEDWP_API_BASE');
			if (!empty($env)) {
				$base = $env;
			}
		}
		if (!$base) {
			$opt = get_option('profeedwp_api_base');
			if (!empty($opt)) {
				$base = $opt;
			}
		}
		// Fallback to the public ProFeedWP API host if nothing configured.
		if (!$base) {
			$base = 'https://api.profeedwp.com';
		}
		return rtrim($base, '/');
	}
}

/**
 * Resolve persistent ProFeedWP install ID
 */
if (!function_exists('profeedwp_get_install_id')) {
	function profeedwp_get_install_id()
	{
		$install_id = get_option('profeedwp_install_id');
		if (!$install_id) {
			// Record the Free limit before a new site can look like an existing installation.
			profeedwp_get_free_post_limit();
			$install_id = wp_generate_uuid4();
			update_option('profeedwp_install_id', $install_id, false);
		}
		return $install_id;
	}
}

/**
 * Build upstream URL for a given endpoint path (without leading /api)
 */
if (!function_exists('profeedwp_build_upstream_url')) {
	function profeedwp_build_upstream_url($path)
	{
		$base = profeedwp_get_api_base_url();
		$path = ltrim($path, '/');
		// Ensure single /api prefix.
		return $base . '/api/' . $path;
	}
}

/**
 * Common headers for upstream requests
 */
if (!function_exists('profeedwp_get_license_context')) {
	function profeedwp_get_license_context()
	{
		$context = array();
		if (!function_exists('profeedwp_fs')) {
			return $context;
		}

		try {
			$fs = profeedwp_fs();
			if (method_exists($fs, 'get_site') && is_object($fs->get_site()) && isset($fs->get_site()->id)) {
				$context['X-ProFeedWP-Freemius-Install'] = (string) $fs->get_site()->id;
			}
			if (method_exists($fs, '_get_license') && is_object($fs->_get_license())) {
				$license = $fs->_get_license();
				if (isset($license->id)) {
					$context['X-ProFeedWP-License-Id'] = (string) $license->id;
				}
			}
		} catch (Exception $e) {
			return $context;
		}

		return $context;
	}
}

if (!function_exists('profeedwp_build_auth_headers')) {
	function profeedwp_build_auth_headers($is_post = false)
	{
		$headers = array();
		$headers['X-ProFeedWP-Site'] = home_url();
		$headers['X-ProFeedWP-Install'] = profeedwp_get_install_id();
		$headers['X-ProFeedWP-Version'] = defined('PROFEEDWP_VERSION') ? PROFEEDWP_VERSION : '';
		$headers = array_merge($headers, profeedwp_get_license_context());
		if ($is_post) {
			$headers['Content-Type'] = 'application/json';
		}
		return $headers;
	}
}

if (!function_exists('profeedwp_normalize_bool_param')) {
	function profeedwp_normalize_bool_param($value)
	{
		if (is_bool($value)) {
			return $value;
		}

		return in_array(strtolower((string) $value), array('1', 'true', 'yes', 'on'), true);
	}
}

if (!function_exists('profeedwp_sanitize_int_param')) {
	function profeedwp_sanitize_int_param($value, $request = null, $param = null)
	{
		return is_numeric($value) ? (int) $value : 0;
	}
}

if (!function_exists('profeedwp_sanitize_company_url')) {
	function profeedwp_sanitize_company_url($company_url, $request = null, $param = null)
	{
		$company_url = is_string($company_url) ? wp_unslash($company_url) : $company_url;
		$company_url = trim((string) $company_url);

		if (false !== stripos($company_url, '%3A') || false !== stripos($company_url, '%2F')) {
			$decoded = rawurldecode($company_url);
			if (is_string($decoded) && '' !== $decoded) {
				$company_url = $decoded;
			}
		}

		if (preg_match('#^(?:[a-z0-9-]+\.)*linkedin\.com/#i', $company_url)) {
			$company_url = 'https://' . $company_url;
		}

		return sanitize_url($company_url);
	}
}

if (!function_exists('profeedwp_is_linkedin_company_url')) {
	function profeedwp_is_linkedin_company_url($company_url, $request = null, $param = null)
	{
		$normalized = profeedwp_normalize_linkedin_company_url($company_url);
		return !empty($normalized);
	}
}

if (!function_exists('profeedwp_normalize_linkedin_company_url')) {
	function profeedwp_normalize_linkedin_company_url($company_url)
	{
		$company_url = profeedwp_sanitize_company_url($company_url);
		$parts = wp_parse_url($company_url);

		if (!is_array($parts) || empty($parts['scheme']) || empty($parts['host']) || empty($parts['path'])) {
			return '';
		}

		if (!in_array(strtolower($parts['scheme']), array('http', 'https'), true)) {
			return '';
		}

		$host = strtolower($parts['host']);
		$is_linkedin_subdomain = strlen($host) > 13 && '.linkedin.com' === substr($host, -13);
		$is_linkedin_host = ('linkedin.com' === $host || 'www.linkedin.com' === $host || $is_linkedin_subdomain);

		if (!$is_linkedin_host) {
			return '';
		}

		$path_segments = array_values(array_filter(explode('/', $parts['path']), 'strlen'));
		$page_type = isset($path_segments[0]) ? strtolower($path_segments[0]) : '';

		if (!in_array($page_type, array('company', 'showcase'), true) || empty($path_segments[1])) {
			return '';
		}

		$slug = trim(rawurldecode($path_segments[1]));

		if (empty($slug)) {
			return '';
		}

		return 'https://www.linkedin.com/' . $page_type . '/' . rawurlencode($slug) . '/';
	}
}

if (!function_exists('profeedwp_get_feed_route_args')) {
	function profeedwp_get_feed_route_args()
	{
		return array(
			'company_url' => array(
				'required' => false,
				'type' => 'string',
				'sanitize_callback' => 'profeedwp_sanitize_company_url',
			),
			'page' => array(
				'required' => false,
				'type' => 'integer',
				'sanitize_callback' => 'profeedwp_sanitize_int_param',
			),
			'page_size' => array(
				'required' => false,
				'type' => 'integer',
				'sanitize_callback' => 'profeedwp_sanitize_int_param',
			),
			'comments' => array(
				'required' => false,
				'type' => 'boolean',
			),
			'no_cache' => array(
				'required' => false,
				'type' => 'boolean',
			),
		);
	}
}

if (!function_exists('profeedwp_get_valid_company_url')) {
	function profeedwp_get_valid_company_url($company_url)
	{
		$raw_company_url = trim((string) $company_url);

		if (empty($raw_company_url)) {
			return new WP_Error('missing_company_url', 'company_url is required', array('status' => 400));
		}

		$input_parts = wp_parse_url(profeedwp_sanitize_company_url($raw_company_url));
		if (is_array($input_parts) && !empty($input_parts['host']) && !empty($input_parts['path'])) {
			$input_host = strtolower($input_parts['host']);
			$is_linkedin_subdomain = strlen($input_host) > 13 && '.linkedin.com' === substr($input_host, -13);
			$is_linkedin_host = ('linkedin.com' === $input_host || 'www.linkedin.com' === $input_host || $is_linkedin_subdomain);
			$input_segments = array_values(array_filter(explode('/', $input_parts['path']), 'strlen'));

			if ($is_linkedin_host && 'school' === strtolower(isset($input_segments[0]) ? $input_segments[0] : '')) {
				return new WP_Error(
					'unsupported_linkedin_school_url',
					__('LinkedIn School Pages are not supported yet. Enter a Company or Showcase Page URL.', 'profeed'),
					array('status' => 400)
				);
			}
		}

		$company_url = profeedwp_normalize_linkedin_company_url($company_url);
		if (empty($company_url)) {
			return new WP_Error(
				'invalid_linkedin_page_url',
				__('Enter a valid LinkedIn Company or Showcase Page URL.', 'profeed'),
				array('status' => 400)
			);
		}

		return $company_url;
	}
}

if (!function_exists('profeedwp_normalize_feed_request')) {
	function profeedwp_normalize_feed_request($request)
	{
		$company_url = profeedwp_get_valid_company_url($request->get_param('company_url'));

		if (is_wp_error($company_url)) {
			return $company_url;
		}

		$page_param = $request->get_param('page');
		$page_size_param = $request->get_param('page_size');
		$page = max(1, (int) (null === $page_param || '' === $page_param ? 1 : $page_param));
		$page_size = max(1, min((int) (null === $page_size_param || '' === $page_size_param ? 20 : $page_size_param), profeedwp_get_post_limit()));
		$comments = profeedwp_normalize_bool_param($request->get_param('comments'));
		$refresh_capability = function_exists('profeedwp_get_refresh_capability') ? profeedwp_get_refresh_capability() : 'manage_options';
		$can_bypass_cache = is_user_logged_in() && current_user_can($refresh_capability);

		return array(
			'query' => array(
				'company_url' => $company_url,
				'page' => $page,
				'page_size' => $page_size,
				'comments' => $comments ? 'true' : 'false',
			),
			'no_cache' => $can_bypass_cache && profeedwp_normalize_bool_param($request->get_param('no_cache')),
		);
	}
}

/**
 * Cache helpers (short-lived caching via transients)
 */
if (!function_exists('profeedwp_cache_ttl_seconds')) {
	function profeedwp_cache_ttl_seconds()
	{
		$ttl = 3600;
		if (has_filter('profeedwp_proxy_cache_ttl')) {
			$filtered = apply_filters('profeedwp_proxy_cache_ttl', $ttl);
			if (is_numeric($filtered)) {
				$ttl = max(0, min((int) $filtered, 3600));
			}
		}
		return $ttl;
	}
}

if (!function_exists('profeedwp_cache_stale_ttl_seconds')) {
	function profeedwp_cache_stale_ttl_seconds($fresh_ttl = null)
	{
		$ttl = defined('DAY_IN_SECONDS') ? 7 * DAY_IN_SECONDS : 604800;
		if (has_filter('profeedwp_proxy_stale_cache_ttl')) {
			$filtered = apply_filters('profeedwp_proxy_stale_cache_ttl', $ttl);
			if (is_numeric($filtered)) {
				$ttl = max(0, (int) $filtered);
			}
		}

		return $ttl;
	}
}

if (!function_exists('profeedwp_cache_key')) {
	function profeedwp_cache_key($endpoint, $params)
	{
		if (!is_array($params)) {
			$params = array();
		}
		ksort($params);
		$encoded = wp_json_encode($params);
		// Version the namespace so responses enriched by the retired HTML scraper
		// cannot be reused as authoritative API media data.
		return 'pfwp_v3_' . md5($endpoint . '|' . (string) $encoded);
	}
}

if (!function_exists('profeedwp_company_hash')) {
	function profeedwp_company_hash($company_url)
	{
		return md5(strtolower(trim((string) $company_url)));
	}
}

if (!function_exists('profeedwp_cache_index_key')) {
	function profeedwp_cache_index_key($company_url)
	{
		return 'pfwp_idx_' . profeedwp_company_hash($company_url);
	}
}

if (!function_exists('profeedwp_cache_lock_key')) {
	function profeedwp_cache_lock_key($cache_key)
	{
		return 'pfwp_lock_' . md5((string) $cache_key);
	}
}

/** Claim a short-lived lock across requests, including sites without an external cache. */
function profeedwp_acquire_feed_cache_lock($lock_key, $ttl = 300)
{
	if (wp_using_ext_object_cache()) {
		return wp_cache_add($lock_key, 1, 'transient', $ttl);
	}
	if (false !== get_transient($lock_key)) {
		return false;
	}
	// Insert the value atomically. Write its expiry first so an interrupted request
	// cannot leave a permanent lock. Contenders cannot replace an existing value.
	update_option('_transient_timeout_' . $lock_key, time() + $ttl, false);
	// A constant value also makes add_option's duplicate-key update a no-op.
	return add_option('_transient_' . $lock_key, 1, '', false);
}

if (!function_exists('profeedwp_cache_envelope')) {
	function profeedwp_cache_envelope($data, $ttl)
	{
		$now = time();

		return array(
			'version' => 2,
			'data' => $data,
			'cached_at' => $now,
			'fresh_until' => $now + max(0, (int) $ttl),
		);
	}
}

if (!function_exists('profeedwp_is_cache_envelope')) {
	function profeedwp_is_cache_envelope($value)
	{
		return is_array($value)
			&& array_key_exists('data', $value)
			&& isset($value['cached_at'])
			&& isset($value['fresh_until']);
	}
}

if (!function_exists('profeedwp_cache_get_entry')) {
	function profeedwp_cache_get_entry($key)
	{
		$value = get_transient($key);
		if ($value === false) {
			return null;
		}

		if (profeedwp_is_cache_envelope($value)) {
			$fresh_until = is_numeric($value['fresh_until']) ? (int) $value['fresh_until'] : 0;

			return array(
				'data' => $value['data'],
				'cached_at' => is_numeric($value['cached_at']) ? (int) $value['cached_at'] : 0,
				'fresh_until' => $fresh_until,
				'is_fresh' => time() <= $fresh_until,
				'is_legacy' => false,
			);
		}

		return array(
			'data' => $value,
			'cached_at' => time(),
			'fresh_until' => time(),
			'is_fresh' => true,
			'is_legacy' => true,
		);
	}
}

if (!function_exists('profeedwp_cache_get')) {
	function profeedwp_cache_get($key)
	{
		$entry = profeedwp_cache_get_entry($key);
		if ($entry === null) {
			return null;
		}

		return $entry['data'];
	}
}

if (!function_exists('profeedwp_cache_set')) {
	function profeedwp_cache_set($key, $data, $ttl)
	{
		$retention = max((int) $ttl, (int) $ttl + profeedwp_cache_stale_ttl_seconds($ttl));
		set_transient($key, profeedwp_cache_envelope($data, $ttl), $retention);
	}
}

if (!function_exists('profeedwp_cache_add_to_index')) {
	function profeedwp_cache_add_to_index($company_url, $key, $ttl, $metadata = array())
	{
		$index_key = profeedwp_cache_index_key($company_url);
		$existing = get_transient($index_key);
		$list = array();

		if (is_array($existing)) {
			foreach ($existing as $existing_key => $existing_value) {
				if (is_string($existing_key) && is_array($existing_value)) {
					$list[$existing_key] = $existing_value;
				} elseif (is_string($existing_value)) {
					$list[$existing_value] = array();
				}
			}
		}

		$list[$key] = array_merge(array(
			'cache_key' => $key,
			'company_url' => $company_url,
		), is_array($metadata) ? $metadata : array());

		$retention = max((int) $ttl, (int) $ttl + profeedwp_cache_stale_ttl_seconds($ttl));
		set_transient($index_key, $list, max($retention + 60, 300));
	}
}

if (!function_exists('profeedwp_cache_get_company_index')) {
	function profeedwp_cache_get_company_index($company_url)
	{
		$index_key = profeedwp_cache_index_key($company_url);
		$existing = get_transient($index_key);
		$list = array();

		if (!is_array($existing)) {
			return $list;
		}

		foreach ($existing as $existing_key => $existing_value) {
			if (is_string($existing_key) && is_array($existing_value)) {
				$list[] = array_merge(array('cache_key' => $existing_key), $existing_value);
			} elseif (is_string($existing_value)) {
				$list[] = array('cache_key' => $existing_value);
			}
		}

		return $list;
	}
}

if (!function_exists('profeedwp_cache_purge_company')) {
	function profeedwp_cache_purge_company($company_url)
	{
		$index_key = profeedwp_cache_index_key($company_url);
		$list = get_transient($index_key);
		if (is_array($list)) {
			foreach ($list as $cache_key => $cache_meta) {
				if (is_string($cache_key) && is_array($cache_meta)) {
					delete_transient($cache_key);
				} elseif (is_string($cache_meta)) {
					delete_transient($cache_meta);
				}
			}
		}
		delete_transient($index_key);
	}
}

if (!function_exists('profeedwp_is_successful_feed_data')) {
	function profeedwp_is_successful_feed_data($data)
	{
		return is_array($data) && (!array_key_exists('success', $data) || true === (bool) $data['success']);
	}
}

if (!function_exists('profeedwp_fetch_feed_from_upstream')) {
	function profeedwp_fetch_feed_from_upstream($endpoint, $query)
	{
		$url = profeedwp_build_upstream_url($endpoint);
		$url = add_query_arg(is_array($query) ? $query : array(), $url);

		$response = wp_remote_get($url, array(
			'headers' => profeedwp_build_auth_headers(false),
			'timeout' => 30,
		));

		if (is_wp_error($response)) {
			return new WP_Error('upstream_error', profeedwp_temporary_feed_failure_message(), array('status' => 502));
		}

		$code = wp_remote_retrieve_response_code($response);
		$body = wp_remote_retrieve_body($response);
		$data = json_decode($body, true);
		if ($data === null && json_last_error() !== JSON_ERROR_NONE) {
			return new WP_Error('invalid_upstream_json', profeedwp_temporary_feed_failure_message(), array('status' => 502));
		}

		return array(
			'code' => $code ?: 200,
			'data' => $data,
		);
	}
}

if (!function_exists('profeedwp_store_feed_cache')) {
	function profeedwp_store_feed_cache($company_url, $cache_key, $endpoint, $query, $data, $ttl)
	{
		if ($ttl <= 0 || !profeedwp_is_successful_feed_data($data)) {
			return;
		}

		profeedwp_cache_set($cache_key, $data, $ttl);
		profeedwp_cache_add_to_index($company_url, $cache_key, $ttl, array(
			'endpoint' => $endpoint,
			'query' => is_array($query) ? $query : array(),
		));
	}
}

if (!function_exists('profeedwp_schedule_feed_cache_refresh')) {
	function profeedwp_schedule_feed_cache_refresh($cache_key, $endpoint, $query, $company_url)
	{
		if (!function_exists('wp_schedule_single_event')) {
			return 'LOCKED';
		}

		$args = array($cache_key, $endpoint, is_array($query) ? $query : array(), $company_url);
		$next_run = function_exists('wp_next_scheduled') ? wp_next_scheduled('profeedwp_refresh_feed_cache', $args) : false;
		if ($next_run) {
			// An existing event is only queued work, not proof that a worker is running.
			if ($next_run <= time() && function_exists('spawn_cron')) {
				spawn_cron(time());
			}
			return 'LOCKED';
		}

		$lock_key = profeedwp_cache_lock_key($cache_key);
		// Queued work is not an active worker. Only workers hold the fetch lock,
		// so a stalled cron event cannot block request-time recovery.
		if (false !== get_transient($lock_key)) {
			return 'LOCKED';
		}

		$scheduled = wp_schedule_single_event(time(), 'profeedwp_refresh_feed_cache', $args);
		if (!$scheduled) {
			return 'LOCKED';
		}

		if (function_exists('spawn_cron')) {
			spawn_cron(time());
		}

		return 'QUEUED';
	}
}

if (!function_exists('profeedwp_schedule_company_cache_refresh')) {
	function profeedwp_schedule_company_cache_refresh($company_url, $force = false)
	{
		$scheduled = array(
			'queued' => 0,
			'locked' => 0,
		);

		foreach (profeedwp_cache_get_company_index($company_url) as $entry) {
			if ($force && !empty($entry['cache_key'])) {
				$cached = profeedwp_cache_get_entry($entry['cache_key']);
				if ($cached !== null) {
					// Keep usable posts, but make the next REST request revalidate now,
					// including legacy entries that have no query metadata yet.
					$value = profeedwp_cache_envelope($cached['data'], 0);
					$value['cached_at'] = $cached['cached_at'];
					$value['fresh_until'] = time() - 301;
					$ttl = profeedwp_cache_ttl_seconds();
					set_transient($entry['cache_key'], $value, max(300, $ttl + profeedwp_cache_stale_ttl_seconds($ttl)));
				}
				delete_transient(profeedwp_cache_lock_key($entry['cache_key']));
			}
			if (empty($entry['cache_key']) || empty($entry['endpoint']) || empty($entry['query']) || !is_array($entry['query'])) {
				continue;
			}

			$status = profeedwp_schedule_feed_cache_refresh($entry['cache_key'], $entry['endpoint'], $entry['query'], $company_url);
			if ('QUEUED' === $status) {
				$scheduled['queued']++;
			} else {
				$scheduled['locked']++;
			}
		}

		return $scheduled;
	}
}

if (!function_exists('profeedwp_refresh_feed_cache_event')) {
	function profeedwp_refresh_feed_cache_event($cache_key, $endpoint, $query, $company_url)
	{
		$lock_key = profeedwp_cache_lock_key($cache_key);
		if (!profeedwp_acquire_feed_cache_lock($lock_key)) {
			return;
		}
		$refreshed = false;

		try {
			$ttl = profeedwp_cache_ttl_seconds();
			$result = profeedwp_fetch_feed_from_upstream($endpoint, is_array($query) ? $query : array());

			if (is_wp_error($result)) {
				return;
			}

			if (200 === (int) $result['code'] && profeedwp_is_successful_feed_data($result['data'])) {
				profeedwp_store_feed_cache($company_url, $cache_key, $endpoint, $query, $result['data'], $ttl);
				$refreshed = true;
			}
		} finally {
			// Failed workers retain the same bounded retry backoff as REST recovery.
			if ($refreshed) {
				delete_transient($lock_key);
			}
		}
	}
}

add_action('profeedwp_refresh_feed_cache', 'profeedwp_refresh_feed_cache_event', 10, 4);

/** Public freshness metadata only; the feed JSON and cache key stay unchanged. */
function profeedwp_feed_cache_metadata($data, $entry = null)
{
	return array(
		'cached_at' => $entry && isset($entry['cached_at']) ? (int) $entry['cached_at'] : 0,
		'fresh_until' => $entry && isset($entry['fresh_until']) ? (int) $entry['fresh_until'] : 0,
		'content_hash' => hash('sha256', (string) wp_json_encode($data)),
	);
}

if (!function_exists('profeedwp_feed_cache_response')) {
	function profeedwp_feed_cache_response($data, $status, $cache_status, $refresh_status = null, $entry = null)
	{
		$resp = new WP_REST_Response($data, $status);
		$resp->header('X-ProFeedWP-Cache', $cache_status);
		$metadata = profeedwp_feed_cache_metadata($data, $entry);
		$resp->header('X-ProFeedWP-Cached-At', (string) $metadata['cached_at']);
		$resp->header('X-ProFeedWP-Fresh-Until', (string) $metadata['fresh_until']);
		$resp->header('X-ProFeedWP-Content-Hash', $metadata['content_hash']);
		$resp->header('Cache-Control', 'no-store, no-cache, must-revalidate, max-age=0');

		if (!empty($refresh_status)) {
			$resp->header('X-ProFeedWP-Refresh', $refresh_status);
		}

		return $resp;
	}
}

if (!function_exists('profeedwp_handle_feed_request')) {
	function profeedwp_handle_feed_request($request)
	{
		$normalized = profeedwp_normalize_feed_request($request);

		if (is_wp_error($normalized)) {
			return $normalized;
		}

		$endpoint = 'linkedin/plugin/v1/company-posts/smart';
		$query = $normalized['query'];
		$company_url = $query['company_url'];
		$no_cache = $normalized['no_cache'];
		$ttl = profeedwp_cache_ttl_seconds();
		$cache_key = profeedwp_cache_key($endpoint, $query);
		$cache_entry = $ttl > 0 ? profeedwp_cache_get_entry($cache_key) : null;

		if (!$no_cache && $cache_entry !== null) {
			if (!empty($cache_entry['is_fresh'])) {
				return profeedwp_feed_cache_response($cache_entry['data'], 200, 'HIT', null, $cache_entry);
			}

			// Give cron five minutes to revalidate normally, then let a REST request
			// recover an abandoned refresh. Rendering remains cache-only, and failed
			// attempts retain both the usable feed and a five-minute retry backoff.
			$lock_key = profeedwp_cache_lock_key($cache_key);
			if ($cache_entry['fresh_until'] <= time() - 300 && profeedwp_acquire_feed_cache_lock($lock_key)) {
				$result = profeedwp_fetch_feed_from_upstream($endpoint, $query);
				if (!is_wp_error($result) && 200 === (int) $result['code'] && profeedwp_is_successful_feed_data($result['data'])) {
					profeedwp_store_feed_cache($company_url, $cache_key, $endpoint, $query, $result['data'], $ttl);
					delete_transient($lock_key);
					return profeedwp_feed_cache_response($result['data'], 200, 'REVALIDATED', null, profeedwp_cache_get_entry($cache_key));
				}
			}

			$refresh_status = profeedwp_schedule_feed_cache_refresh($cache_key, $endpoint, $query, $company_url);
			return profeedwp_feed_cache_response($cache_entry['data'], 200, 'STALE', $refresh_status, $cache_entry);
		}

		$result = profeedwp_fetch_feed_from_upstream($endpoint, $query);
		if (is_wp_error($result)) {
			if ($cache_entry !== null) {
				return profeedwp_feed_cache_response($cache_entry['data'], 200, 'STALE', null, $cache_entry);
			}

			$status = $result->get_error_data('status');
			return new WP_Error($result->get_error_code(), $result->get_error_message(), array('status' => $status ? (int) $status : 502));
		}

		$code = isset($result['code']) ? (int) $result['code'] : 200;
		$data = isset($result['data']) ? $result['data'] : null;
		if ($code >= 400) {
			$data = is_array($data) ? $data : array();
			$data['message'] = profeedwp_public_feed_error_message($data, $code);
		}

		if (200 === $code && profeedwp_is_successful_feed_data($data)) {
			profeedwp_store_feed_cache($company_url, $cache_key, $endpoint, $query, $data, $ttl);
			return profeedwp_feed_cache_response($data, 200, $no_cache ? 'BYPASS' : 'MISS', null, $ttl > 0 ? profeedwp_cache_get_entry($cache_key) : null);
		}

		if ($cache_entry !== null) {
			return profeedwp_feed_cache_response($cache_entry['data'], 200, 'STALE', null, $cache_entry);
		}

		return profeedwp_feed_cache_response($data, $code ?: 200, $no_cache ? 'BYPASS' : 'MISS');
	}
}

add_action('rest_api_init', function () {
	$namespace = 'profeedwp/v1';

	// GET /linkedin/company-posts
	register_rest_route($namespace, '/linkedin/company-posts', array(
		'methods' => 'GET',
		'callback' => 'profeedwp_handle_feed_request',
		'permission_callback' => '__return_true',
		'args' => profeedwp_get_feed_route_args(),
	));

	// GET /linkedin/company-posts/smart
	register_rest_route($namespace, '/linkedin/company-posts/smart', array(
		'methods' => 'GET',
		'callback' => 'profeedwp_handle_feed_request',
		'permission_callback' => '__return_true',
		'args' => profeedwp_get_feed_route_args(),
	));

	// POST /linkedin/company-posts/scrape
	register_rest_route($namespace, '/linkedin/company-posts/scrape', array(
		'methods' => 'POST',
		'callback' => function ($request) {
			$params = $request->get_json_params();
			if (!is_array($params)) {
				$params = array();
			}
			$company_url = isset($params['company_url']) ? $params['company_url'] : $request->get_param('company_url');
			$company_url = profeedwp_get_valid_company_url($company_url);

			if (is_wp_error($company_url)) {
				return $company_url;
			}

			$comments = isset($params['comments']) ? profeedwp_normalize_bool_param($params['comments']) : false;

			$url = profeedwp_build_upstream_url('linkedin/plugin/v1/company-posts/refresh');
			$body = wp_json_encode(array(
				'company_url' => $company_url,
				'comments' => $comments,
			));
			$response = wp_remote_post($url, array(
				'headers' => profeedwp_build_auth_headers(true),
				'body' => $body,
				'timeout' => 30,
			));
			if (is_wp_error($response)) {
				return new WP_Error('upstream_error', profeedwp_temporary_feed_failure_message(), array('status' => 502));
			}
			$code = wp_remote_retrieve_response_code($response);
			$resp_body = wp_remote_retrieve_body($response);
			$data = json_decode($resp_body, true);
			if ($data === null && json_last_error() !== JSON_ERROR_NONE) {
				return new WP_Error('invalid_upstream_json', profeedwp_temporary_feed_failure_message(), array('status' => 502));
			}
			if ($code >= 400 || (is_array($data) && isset($data['success']) && !$data['success'])) {
				$data = is_array($data) ? $data : array();
				$data['message'] = profeedwp_public_feed_error_message($data, $code);
			}
			// On successful scrape, refresh known cached variants in the background
			// without deleting the last usable payload shown to visitors.
			$cooldown = 403 === (int) $code && is_array($data) && isset($data['error']) && 'REFRESH_COOLDOWN_ACTIVE' === $data['error'];
			if (($code === 200 && profeedwp_is_successful_feed_data($data)) || $cooldown) {
				profeedwp_schedule_company_cache_refresh($company_url, true);
			}
			return new WP_REST_Response($data, $code ?: 200);
		},
		'permission_callback' => function () {
			$capability = function_exists('profeedwp_get_refresh_capability') ? profeedwp_get_refresh_capability() : 'manage_options';
			return current_user_can($capability);
		},
		'args' => array(
			'company_url' => array(
				'required' => false,
				'type' => 'string',
				'sanitize_callback' => 'profeedwp_sanitize_company_url',
			),
			'comments' => array(
				'required' => false,
				'type' => 'boolean',
			),
		),
	));
});
