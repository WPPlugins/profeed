<?php
/**
 * ProFeed block registration
 */

// Prevent direct access
if (!defined('ABSPATH')) {
    exit;
}

/**
 * Register the ProFeed block
 */
if (!function_exists('profeedwp_register_block')) {
    function profeedwp_register_block() {
        register_block_type(__DIR__, array('render_callback' => 'profeedwp_render_block'));
    }
}

add_action('init', 'profeedwp_register_block');

// Add admin notice for ProFeed management
if (is_admin()) {
    add_action('admin_notices', function () {
        $current_screen = get_current_screen();
        if ($current_screen && $current_screen->id === 'dashboard') {
            echo '<div class="notice notice-info is-dismissible">';
            echo '<p>' . esc_html__('ProFeed is active. Configure your LinkedIn feed settings in the block editor.', 'profeed') . '</p>';
            echo '</div>';
        }
    });
} 
