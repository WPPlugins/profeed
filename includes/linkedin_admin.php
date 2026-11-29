<?php
/** ProFeedWP Admin functionality */

// Prevent direct access
if (!defined('ABSPATH')) {
	exit;
}

require_once __DIR__ . '/feed_errors.php';

// Keep the declaration conditional: an unconditional class is registered by PHP
// before this file executes, which made the old class_exists guard skip booting it.
if (!class_exists('ProFeedWP_Admin')) {

class ProFeedWP_Admin
{
	public function __construct()
	{
		add_action('wp_ajax_profeedwp_refresh_feed', array($this, 'handle_refresh_request'));
		add_action('admin_enqueue_scripts', array($this, 'enqueue_admin_scripts'));
	}

	/**
	 * Handle AJAX refresh request
	 */
	public function handle_refresh_request()
	{
		check_ajax_referer('profeedwp_refresh_nonce', 'nonce');

		// Check user permissions
		$capability = function_exists('profeedwp_get_refresh_capability') ? profeedwp_get_refresh_capability() : 'manage_options';
		if (!current_user_can($capability)) {
			wp_send_json_error(array('message' => __('Insufficient permissions', 'profeed')), 403);
		}

		$company_url = isset($_POST['company_url']) ? sanitize_url(wp_unslash($_POST['company_url'])) : '';

		if (function_exists('profeedwp_get_valid_company_url')) {
			$company_url = profeedwp_get_valid_company_url($company_url);

			if (is_wp_error($company_url)) {
				$status = $company_url->get_error_data('status');
				wp_send_json_error(array('message' => $company_url->get_error_message()), $status ? (int) $status : 400);
			}
		} else {
			$company_url = sanitize_url($company_url);
		}

		if (empty($company_url)) {
			wp_send_json_error(array('message' => __('LinkedIn Page URL is required', 'profeed')), 400);
		}

		// Make POST request directly to upstream with proxy auth headers
		if (function_exists('profeedwp_build_upstream_url')) {
			$api_url = profeedwp_build_upstream_url('linkedin/plugin/v1/company-posts/refresh');
		} else {
			$api_url = 'https://api.profeedwp.com/api/linkedin/plugin/v1/company-posts/refresh';
		}

		$headers = array('Content-Type' => 'application/json');
		if (function_exists('profeedwp_build_auth_headers')) {
			$headers = profeedwp_build_auth_headers(true);
		}

		$response = wp_remote_post($api_url, array(
			'headers' => $headers,
			'body' => wp_json_encode(array(
				'company_url' => $company_url,
				'comments' => false,
			)),
			'timeout' => 30,
		));

		if (is_wp_error($response)) {
			wp_send_json_error(array('message' => profeedwp_temporary_feed_failure_message()), 502);
		}

		$response_code = wp_remote_retrieve_response_code($response);
		$response_body = wp_remote_retrieve_body($response);
		$data = json_decode($response_body, true);
		$has_valid_json = !($data === null && json_last_error() !== JSON_ERROR_NONE);

		if (!$has_valid_json && $response_code === 200) {
			wp_send_json_error(array('message' => profeedwp_temporary_feed_failure_message()), 502);
		}

		if (!$has_valid_json) {
			$data = array();
		}

		if ($response_code === 200) {
			if ($data && isset($data['success']) && $data['success']) {
				// Keep the last usable cache visible while known variants refresh in the background.
				if (function_exists('profeedwp_schedule_company_cache_refresh')) {
					profeedwp_schedule_company_cache_refresh($company_url, true);
				}
				$posts_count = 0;
				if (isset($data['new_posts']) && is_numeric($data['new_posts'])) {
					$posts_count = (int) $data['new_posts'];
				} elseif (isset($data['posts']) && is_array($data['posts'])) {
					$posts_count = count($data['posts']);
				}
				wp_send_json_success(array(
					'message' => __('LinkedIn feed refreshed successfully!', 'profeed'),
					'posts_count' => $posts_count,
					'company_url' => $company_url,
					'timestamp' => current_time('mysql'),
				));
			} else {
				wp_send_json_error(array(
					'message' => profeedwp_public_feed_error_message($data, 502),
					'error' => isset($data['error']) ? $data['error'] : null,
					'code' => isset($data['code']) ? $data['code'] : $response_code,
				), 502);
			}
		} else {
			$message = profeedwp_public_feed_error_message($data, $response_code);

			if ($this->is_refresh_cooldown_response($response_code, $data)) {
				if (function_exists('profeedwp_schedule_company_cache_refresh')) {
					profeedwp_schedule_company_cache_refresh($company_url, true);
				}

				wp_send_json_success(array(
					'message' => __('LinkedIn refresh cooldown is active. The WordPress feed cache will revalidate on its next request; existing posts stay visible.', 'profeed'),
					'warning' => $message,
					'error' => 'REFRESH_COOLDOWN_ACTIVE',
					'company_url' => $company_url,
					'timestamp' => current_time('mysql'),
				));
			}

			wp_send_json_error(array(
				'message' => $message,
				'error' => isset($data['error']) ? $data['error'] : null,
				'code' => isset($data['code']) ? $data['code'] : $response_code,
			), $response_code ? (int) $response_code : 502);
		}
	}

	/**
	 * Check whether the upstream response is the refresh cooldown guard.
	 */
	private function is_refresh_cooldown_response($response_code, $data)
	{
		return 403 === (int) $response_code
			&& is_array($data)
			&& isset($data['error'])
			&& 'REFRESH_COOLDOWN_ACTIVE' === $data['error'];
	}

	/**
	 * Detect local/development installs where repeated manual refreshes are part of testing.
	 */
	private function is_local_testing_environment()
	{
		if (function_exists('wp_get_environment_type')) {
			$environment_type = wp_get_environment_type();

			if (in_array($environment_type, array('local', 'development'), true)) {
				return true;
			}
		}

		$hosts = array();
		$home_host = wp_parse_url(home_url(), PHP_URL_HOST);

		if (!empty($home_host)) {
			$hosts[] = $home_host;
		}

		if (!empty($_SERVER['HTTP_HOST'])) {
			$hosts[] = sanitize_text_field(wp_unslash($_SERVER['HTTP_HOST']));
		}

		foreach ($hosts as $host) {
			$host = strtolower(trim((string) $host));
			$host = preg_replace('/:\d+$/', '', $host);

			if (in_array($host, array('localhost', '127.0.0.1', '::1'), true)) {
				return true;
			}

			if (preg_match('/\.(localhost|local|test|invalid)$/', $host)) {
				return true;
			}

			if (preg_match('/^(10\.|192\.168\.|172\.(1[6-9]|2\d|3[0-1])\.)/', $host)) {
				return true;
			}
		}

		return false;
	}

	/**
	 * Enqueue admin scripts
	 */
	public function enqueue_admin_scripts($hook)
	{
		// Only load on our admin page
		if (!in_array($hook, array('settings_page_profeedwp-admin', 'toplevel_page_profeedwp-admin', 'tools_page_profeedwp-admin'), true)) {
			return;
		}

		// A dedicated footer handle also works when another plugin has already
		// printed jQuery before this enqueue hook runs.
		wp_register_script('profeedwp-admin-refresh', false, array('jquery'), PROFEEDWP_VERSION, true);
		wp_enqueue_script('profeedwp-admin-refresh');
		wp_add_inline_script('profeedwp-admin-refresh', $this->get_admin_js());

		// Add nonce for AJAX security
		wp_localize_script('profeedwp-admin-refresh', 'profeedwp_ajax', array(
			'ajax_url' => admin_url('admin-ajax.php'),
			'nonce' => wp_create_nonce('profeedwp_refresh_nonce'),
			'labels' => array(
				'unknown' => __('Unknown response', 'profeed'),
				'cooldown' => __('Cooldown active', 'profeed'),
				'success' => __('Success', 'profeed'),
				'upstream' => __('Upstream message', 'profeed'),
				'newPosts' => __('New posts found', 'profeed'),
				'refreshedAt' => __('Refreshed at', 'profeed'),
				'lastRefresh' => __('Last refresh', 'profeed'),
				'pageUrl' => __('LinkedIn Page URL', 'profeed'),
				'postsCount' => __('Posts count', 'profeed'),
				'error' => __('Error', 'profeed'),
				'requestFailed' => __('Request failed', 'profeed'),
			),
		));
	}

	/**
	 * Get admin JavaScript
	 */
	private function get_admin_js()
	{
		return "
        jQuery(document).ready(function(\$) {
            \$('#profeedwp-refresh-form').on('submit', function(e) {
                e.preventDefault();

                var btn = \$('#refresh-profeedwp-btn');
                var spinner = \$('#refresh-spinner');
                var result = \$('#refresh-result');
                var companyUrl = \$('#company_url').val();
                var labels = profeedwp_ajax.labels;

                // Show loading state
                btn.prop('disabled', true);
                spinner.show();
                result.empty();

                function getMessage(value) {
                    if (typeof value === 'string') {
                        return value;
                    }

                    if (value && typeof value.message === 'string') {
                        return value.message;
                    }

                    return labels.unknown;
                }

                function getResponsePayload(xhr) {
                    if (xhr && xhr.responseJSON) {
                        return xhr.responseJSON.data || xhr.responseJSON;
                    }

                    return null;
                }

                function getNoticeType(value) {
                    var errorCode = value && (value.error || value.code);

                    if (errorCode === 'REFRESH_COOLDOWN_ACTIVE') {
                        return 'warning';
                    }

                    return 'error';
                }

                function addField(container, label, value) {
                    container
                        .append(jQuery('<p>').append(
                            jQuery('<strong>').text(label + ': '),
                            document.createTextNode(String(value == null ? '' : value))
                        ));
                }

                function renderNotice(target, type, title, message) {
                    var notice = jQuery('<div>').addClass('notice notice-' + type);
                    notice.append(jQuery('<p>').append(
                        jQuery('<strong>').text(title + ': '),
                        document.createTextNode(String(message || ''))
                    ));
                    target.empty().append(notice);
                    return notice;
                }

                \$.ajax({
                    url: profeedwp_ajax.ajax_url,
                    type: 'POST',
                    data: {
                        action: 'profeedwp_refresh_feed',
                        company_url: companyUrl,
                        nonce: profeedwp_ajax.nonce
                    },
                    success: function(response) {
                        if (response.success) {
                            var noticeType = response.data.warning ? 'warning' : 'success';
                            var noticeTitle = response.data.warning ? labels.cooldown : labels.success;
                            var successNotice = renderNotice(result, noticeType, noticeTitle, response.data.message);

                            if (response.data.warning) {
                                addField(successNotice, labels.upstream, response.data.warning);
                            } else {
                                addField(successNotice, labels.newPosts, response.data.posts_count);
                            }

                            addField(successNotice, labels.refreshedAt, response.data.timestamp);

                            // Update feed status
                            var feedStatus = \$('#feed-status').empty();
                            addField(feedStatus, labels.lastRefresh, response.data.timestamp);
                            addField(feedStatus, labels.pageUrl, response.data.company_url);

                            if (!response.data.warning) {
                                addField(feedStatus, labels.postsCount, response.data.posts_count);
                            }
                        } else {
                            renderNotice(result, getNoticeType(response.data), labels.error, getMessage(response.data));
                        }
                    },
                    error: function(xhr, status, error) {
                        var payload = getResponsePayload(xhr);
                        renderNotice(result, getNoticeType(payload), labels.requestFailed, payload ? getMessage(payload) : error);
                    },
                    complete: function() {
                        // Hide loading state
                        btn.prop('disabled', false);
                        spinner.hide();
                    }
                });
            });
        });
        ";
	}
}

// Initialize the admin class
new ProFeedWP_Admin();
}
