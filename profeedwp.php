<?php

/**
 * Plugin Name:       ProFeed
 * Description:       Display posts from LinkedIn Company and Showcase Pages in a customizable feed.
 * Requires at least: 5.8
 * Requires PHP:      7.0
 * Version:           1.7.0
 * Author:            ProFeed Team
 * License:           GPL-2.0-or-later
 * License URI:       https://www.gnu.org/licenses/gpl-2.0.html
 * Text Domain:       profeed
 * Domain Path:       /languages
 *
 * @package           profeedwp
 */
// Prevent direct access
if ( !defined( 'ABSPATH' ) ) {
    exit;
}
// Freemius integration
if ( !function_exists( 'profeedwp_migrate_freemius_slug_storage_1416' ) ) {
    function profeedwp_migrate_freemius_slug_storage_1416() {
        profeedwp_load_freemius_entity_classes_1416();
        $option_names = array('fs_accounts', 'fs_dbg_accounts');
        foreach ( $option_names as $option_name ) {
            profeedwp_migrate_freemius_slug_storage_option_1416( $option_name, false );
            if ( is_multisite() ) {
                profeedwp_migrate_freemius_slug_storage_option_1416( $option_name, true );
            }
        }
    }

}
if ( !function_exists( 'profeedwp_migrate_freemius_slug_storage_option_1416' ) ) {
    function profeedwp_migrate_freemius_slug_storage_option_1416(  $option_name, $network_level  ) {
        $accounts = ( $network_level ? get_site_option( $option_name ) : get_option( $option_name ) );
        if ( !is_array( $accounts ) ) {
            return;
        }
        $old_slugs = array(
            'profeedwp',
            'profeedwp-pro',
            'profeedwp-lite',
            'profeed-lite'
        );
        $new_slug = 'profeed';
        $changed = false;
        foreach ( array(
            'plugin_data',
            'plugins',
            'sites',
            'prev_sites',
            'plans',
            'updates'
        ) as $section ) {
            if ( empty( $accounts[$section] ) || !is_array( $accounts[$section] ) ) {
                continue;
            }
            $old_slug = profeedwp_find_freemius_source_slug_1416( $accounts[$section], $old_slugs );
            if ( null === $old_slug ) {
                continue;
            }
            if ( !array_key_exists( $new_slug, $accounts[$section] ) ) {
                $accounts[$section][$new_slug] = profeedwp_rewrite_freemius_slug_value_1416( $accounts[$section][$old_slug], $old_slug, $new_slug );
                $changed = true;
                continue;
            }
            if ( in_array( $section, array('sites', 'prev_sites'), true ) && profeedwp_freemius_value_has_license_1416( $accounts[$section][$old_slug] ) && !profeedwp_freemius_value_has_license_1416( $accounts[$section][$new_slug] ) ) {
                $accounts[$section][$new_slug] = profeedwp_rewrite_freemius_slug_value_1416( $accounts[$section][$old_slug], $old_slug, $new_slug );
                $changed = true;
            }
        }
        if ( !empty( $accounts['file_slug_map'] ) && is_array( $accounts['file_slug_map'] ) ) {
            foreach ( array(
                'profeedwp/profeedwp.php',
                'profeedwp-pro/profeedwp.php',
                'profeedwp-lite/profeedwp.php',
                'profeed-lite/profeedwp.php',
                'profeed/profeedwp.php'
            ) as $basename ) {
                if ( isset( $accounts['file_slug_map'][$basename] ) && in_array( $accounts['file_slug_map'][$basename], $old_slugs, true ) ) {
                    $accounts['file_slug_map'][$basename] = $new_slug;
                    $changed = true;
                }
            }
        }
        if ( !empty( $accounts['id_slug_type_path_map'][19905] ) && is_array( $accounts['id_slug_type_path_map'][19905] ) ) {
            if ( empty( $accounts['id_slug_type_path_map'][19905]['slug'] ) || in_array( $accounts['id_slug_type_path_map'][19905]['slug'], $old_slugs, true ) ) {
                $accounts['id_slug_type_path_map'][19905]['slug'] = $new_slug;
                $changed = true;
            }
        }
        if ( profeedwp_normalize_freemius_plans_1416( $accounts, array_merge( $old_slugs, array($new_slug) ) ) ) {
            $changed = true;
        }
        if ( !$changed ) {
            return;
        }
        if ( $network_level ) {
            update_site_option( $option_name, $accounts );
        } else {
            update_option( $option_name, $accounts, false );
        }
    }

}
if ( !function_exists( 'profeedwp_load_freemius_entity_classes_1416' ) ) {
    function profeedwp_load_freemius_entity_classes_1416() {
        if ( class_exists( 'FS_Site', false ) ) {
            return;
        }
        $includes_path = ( defined( 'WP_FS__DIR_INCLUDES' ) ? WP_FS__DIR_INCLUDES : __DIR__ . '/vendor/freemius/includes' );
        $entities_path = rtrim( $includes_path, '/\\' ) . '/entities';
        $entity_files = array(
            'FS_Entity'         => 'class-fs-entity.php',
            'FS_Scope_Entity'   => 'class-fs-scope-entity.php',
            'FS_User'           => 'class-fs-user.php',
            'FS_Site'           => 'class-fs-site.php',
            'FS_Plugin'         => 'class-fs-plugin.php',
            'FS_Plugin_Tag'     => 'class-fs-plugin-tag.php',
            'FS_Plugin_Plan'    => 'class-fs-plugin-plan.php',
            'FS_Plugin_License' => 'class-fs-plugin-license.php',
            'FS_Subscription'   => 'class-fs-subscription.php',
        );
        foreach ( $entity_files as $class_name => $file_name ) {
            $file_path = $entities_path . '/' . $file_name;
            if ( !class_exists( $class_name, false ) && file_exists( $file_path ) ) {
                require_once $file_path;
            }
        }
    }

}
if ( !function_exists( 'profeedwp_normalize_freemius_plans_1416' ) ) {
    function profeedwp_normalize_freemius_plans_1416(  &$accounts, $slugs  ) {
        if ( empty( $accounts['plans'] ) || !is_array( $accounts['plans'] ) ) {
            return false;
        }
        $changed = false;
        foreach ( $slugs as $slug ) {
            if ( empty( $accounts['plans'][$slug] ) || !is_array( $accounts['plans'][$slug] ) ) {
                continue;
            }
            $normalized = array_values( $accounts['plans'][$slug] );
            if ( $normalized !== $accounts['plans'][$slug] ) {
                $accounts['plans'][$slug] = $normalized;
                $changed = true;
            }
        }
        return $changed;
    }

}
if ( !function_exists( 'profeedwp_find_freemius_source_slug_1416' ) ) {
    function profeedwp_find_freemius_source_slug_1416(  $section_data, $old_slugs  ) {
        foreach ( $old_slugs as $old_slug ) {
            if ( array_key_exists( $old_slug, $section_data ) && profeedwp_freemius_value_has_license_1416( $section_data[$old_slug] ) ) {
                return $old_slug;
            }
        }
        foreach ( $old_slugs as $old_slug ) {
            if ( array_key_exists( $old_slug, $section_data ) ) {
                return $old_slug;
            }
        }
        return null;
    }

}
if ( !function_exists( 'profeedwp_freemius_value_has_license_1416' ) ) {
    function profeedwp_freemius_value_has_license_1416(  $value  ) {
        return !empty( profeedwp_freemius_value_get_property_1416( $value, 'license_id' ) );
    }

}
if ( !function_exists( 'profeedwp_freemius_value_get_property_1416' ) ) {
    function profeedwp_freemius_value_get_property_1416(  $value, $key  ) {
        if ( is_array( $value ) ) {
            return ( array_key_exists( $key, $value ) ? $value[$key] : null );
        }
        if ( is_object( $value ) ) {
            $properties = ( profeedwp_freemius_value_is_incomplete_object_1416( $value ) ? (array) $value : get_object_vars( $value ) );
            return ( array_key_exists( $key, $properties ) ? $properties[$key] : null );
        }
        return null;
    }

}
if ( !function_exists( 'profeedwp_freemius_value_is_incomplete_object_1416' ) ) {
    function profeedwp_freemius_value_is_incomplete_object_1416(  $value  ) {
        return is_object( $value ) && '__PHP_Incomplete_Class' === get_class( $value );
    }

}
if ( !function_exists( 'profeedwp_freemius_value_to_mutable_object_1416' ) ) {
    function profeedwp_freemius_value_to_mutable_object_1416(  $value  ) {
        if ( !profeedwp_freemius_value_is_incomplete_object_1416( $value ) ) {
            return clone $value;
        }
        $properties = (array) $value;
        unset($properties['__PHP_Incomplete_Class_Name']);
        return (object) $properties;
    }

}
if ( !function_exists( 'profeedwp_rewrite_freemius_slug_value_1416' ) ) {
    function profeedwp_rewrite_freemius_slug_value_1416(  $value, $old_slug, $new_slug  ) {
        if ( is_array( $value ) ) {
            foreach ( array('slug', 'plugin_slug') as $key ) {
                if ( isset( $value[$key] ) && $old_slug === $value[$key] ) {
                    $value[$key] = $new_slug;
                }
            }
            if ( empty( $value['premium_slug'] ) || 'profeedwp-pro' === $value['premium_slug'] ) {
                $value['premium_slug'] = 'profeedwp';
            }
            if ( isset( $value['file'] ) && 'profeedwp-pro/profeedwp.php' === $value['file'] ) {
                $value['file'] = 'profeedwp/profeedwp.php';
            }
            return $value;
        }
        if ( is_object( $value ) ) {
            $value = profeedwp_freemius_value_to_mutable_object_1416( $value );
            foreach ( array('slug', 'plugin_slug') as $key ) {
                if ( $old_slug === profeedwp_freemius_value_get_property_1416( $value, $key ) ) {
                    $value->{$key} = $new_slug;
                }
            }
            $premium_slug = profeedwp_freemius_value_get_property_1416( $value, 'premium_slug' );
            if ( empty( $premium_slug ) || 'profeedwp-pro' === $premium_slug ) {
                $value->premium_slug = 'profeedwp';
            }
            if ( 'profeedwp-pro/profeedwp.php' === profeedwp_freemius_value_get_property_1416( $value, 'file' ) ) {
                $value->file = 'profeedwp/profeedwp.php';
            }
        }
        return $value;
    }

}
if ( !function_exists( 'profeedwp_fs' ) ) {
    // Create a helper function for easy SDK access.
    function profeedwp_fs() {
        global $profeedwp_fs;
        if ( !isset( $profeedwp_fs ) ) {
            // Include Freemius SDK.
            require_once dirname( __FILE__ ) . '/vendor/freemius/start.php';
            profeedwp_migrate_freemius_slug_storage_1416();
            $profeedwp_fs = fs_dynamic_init( array(
                'id'               => '19905',
                'slug'             => 'profeed',
                'premium_slug'     => 'profeedwp',
                'type'             => 'plugin',
                'public_key'       => 'pk_dd1363897f17b773af46bf0a35d06',
                'is_premium'       => false,
                'premium_suffix'   => 'Pro',
                'has_addons'       => false,
                'has_paid_plans'   => true,
                'is_org_compliant' => true,
                'menu'             => array(
                    'first-path' => 'plugins.php',
                    'support'    => false,
                ),
                'is_live'          => true,
            ) );
        }
        return $profeedwp_fs;
    }

    // Init Freemius.
    profeedwp_fs();
    // Signal that SDK was initiated.
    do_action( 'profeedwp_fs_loaded' );
}
// Define plugin constants
if ( !defined( 'PROFEEDWP_VERSION' ) ) {
    define( 'PROFEEDWP_VERSION', '1.7.0' );
}
if ( !function_exists( 'profeedwp_get_active_package_conflicts' ) ) {
    function profeedwp_get_active_package_conflicts(  $current_file  ) {
        if ( !is_admin() ) {
            return array();
        }
        if ( !function_exists( 'is_plugin_active' ) ) {
            require_once ABSPATH . 'wp-admin/includes/plugin.php';
        }
        $current_plugin = plugin_basename( $current_file );
        $known_packages = array(
            'profeed/profeedwp.php',
            'profeed-lite/profeedwp.php',
            'profeedwp-lite/profeedwp.php',
            'profeedwp/profeedwp.php',
            'profeedwp-pro/profeedwp.php'
        );
        $active_conflicts = array();
        foreach ( $known_packages as $package ) {
            if ( $package !== $current_plugin && is_plugin_active( $package ) ) {
                $active_conflicts[] = $package;
            }
        }
        return $active_conflicts;
    }

}
if ( !function_exists( 'profeedwp_render_package_conflict_notice' ) ) {
    function profeedwp_render_package_conflict_notice() {
        if ( !current_user_can( 'activate_plugins' ) ) {
            return;
        }
        $conflicts = profeedwp_get_active_package_conflicts( __FILE__ );
        if ( empty( $conflicts ) ) {
            return;
        }
        ?>
		<div class="notice notice-warning">
			<p>
				<?php 
        esc_html_e( 'More than one ProFeed package is active. Keep either the free ProFeed plugin or the ProFeedWP Pro plugin active to avoid duplicate blocks and settings.', 'profeed' );
        ?>
			</p>
		</div>
		<?php 
    }

}
add_action( 'admin_notices', 'profeedwp_render_package_conflict_notice' );
if ( !defined( 'PROFEEDWP_PLUGIN_URL' ) ) {
    define( 'PROFEEDWP_PLUGIN_URL', plugin_dir_url( __FILE__ ) );
}
if ( !defined( 'PROFEEDWP_PLUGIN_PATH' ) ) {
    define( 'PROFEEDWP_PLUGIN_PATH', plugin_dir_path( __FILE__ ) );
}
if ( !function_exists( 'profeedwp_register_freemius_branding' ) ) {
    function profeedwp_register_freemius_branding() {
        if ( !function_exists( 'profeedwp_fs' ) ) {
            return;
        }
        profeedwp_fs()->add_filter( 'plugin_icon', function () {
            return PROFEEDWP_PLUGIN_PATH . 'assets/img/profeedwp-icon.png';
        } );
        profeedwp_fs()->add_filter( 'pricing/css_path', function () {
            return PROFEEDWP_PLUGIN_PATH . 'assets/css/freemius-pricing.css';
        } );
    }

}
profeedwp_register_freemius_branding();
add_action( 'profeedwp_fs_loaded', 'profeedwp_register_freemius_branding' );
if ( !function_exists( 'profeedwp_enqueue_freemius_pricing_branding' ) ) {
    function profeedwp_enqueue_freemius_pricing_branding() {
        if ( !is_admin() || empty( $_GET['page'] ) ) {
            return;
        }
        $page = sanitize_key( wp_unslash( $_GET['page'] ) );
        if ( false === strpos( $page, 'profeedwp' ) && false === strpos( $page, 'profeed' ) && false === strpos( $page, 'profeedwp-lite' ) ) {
            return;
        }
        $pricing_css_path = PROFEEDWP_PLUGIN_PATH . 'assets/css/freemius-pricing.css';
        $pricing_js_path = PROFEEDWP_PLUGIN_PATH . 'assets/js/freemius-pricing.js';
        $pricing_css_version = ( file_exists( $pricing_css_path ) ? (string) filemtime( $pricing_css_path ) : PROFEEDWP_VERSION );
        $pricing_js_version = ( file_exists( $pricing_js_path ) ? (string) filemtime( $pricing_js_path ) : PROFEEDWP_VERSION );
        wp_enqueue_style(
            'profeedwp-freemius-pricing',
            PROFEEDWP_PLUGIN_URL . 'assets/css/freemius-pricing.css',
            array(),
            $pricing_css_version
        );
        wp_enqueue_script(
            'profeedwp-freemius-pricing',
            PROFEEDWP_PLUGIN_URL . 'assets/js/freemius-pricing.js',
            array(),
            $pricing_js_version,
            true
        );
        wp_localize_script( 'profeedwp-freemius-pricing', 'profeedwpFreemiusPricing', array(
            'singleIcon'     => PROFEEDWP_PLUGIN_URL . 'assets/img/pricing-single.png',
            'freelancerIcon' => PROFEEDWP_PLUGIN_URL . 'assets/img/pricing-freelancer.png',
            'agencyIcon'     => PROFEEDWP_PLUGIN_URL . 'assets/img/pricing-agency.png',
            'heading'        => __( 'Plans and Pricing', 'profeed' ),
            'intro'          => __( 'Choose the plan that fits your site or client work.', 'profeed' ),
            'buy'            => __( 'Buy now', 'profeed' ),
            'plans'          => array(
                'single'     => array(
                    'title'       => __( 'Single site', 'profeed' ),
                    'description' => __( 'Add unlimited LinkedIn feeds to one WordPress site.', 'profeed' ),
                    'feature'     => __( 'Use on 1 website', 'profeed' ),
                ),
                'freelancer' => array(
                    'title'       => __( 'Freelancer', 'profeed' ),
                    'description' => __( 'Use ProFeedWP on up to 5 client sites or projects.', 'profeed' ),
                    'feature'     => __( 'Use on 5 websites', 'profeed' ),
                ),
                'agency'     => array(
                    'title'       => __( 'Agency', 'profeed' ),
                    'description' => __( 'Unlimited sites and feeds. Perfect for teams managing multiple clients.', 'profeed' ),
                    'feature'     => __( 'Unlimited number of websites', 'profeed' ),
                ),
            ),
        ) );
    }

}
add_action( 'admin_enqueue_scripts', 'profeedwp_enqueue_freemius_pricing_branding' );
// Default API base.
if ( !defined( 'PROFEEDWP_API_BASE' ) ) {
    define( 'PROFEEDWP_API_BASE', 'https://api.profeedwp.com' );
}
if ( !defined( 'PROFEEDWP_PRO_FEATURES_URL' ) ) {
    define( 'PROFEEDWP_PRO_FEATURES_URL', 'https://profeedwp.com/pricing/' );
}
if ( !function_exists( 'profeedwp_is_premium_package' ) ) {
    function profeedwp_is_premium_package() {
        if ( !function_exists( 'profeedwp_fs' ) ) {
            return false;
        }
        $freemius = profeedwp_fs();
        return is_object( $freemius ) && method_exists( $freemius, 'is_premium' ) && $freemius->is_premium();
    }

}
if ( !function_exists( 'profeedwp_should_show_pro_marketing' ) ) {
    function profeedwp_should_show_pro_marketing() {
        return !profeedwp_is_premium_package();
    }

}
if ( !function_exists( 'profeedwp_get_admin_capability' ) ) {
    function profeedwp_get_admin_capability() {
        return apply_filters( 'profeedwp_admin_capability', 'manage_options' );
    }

}
if ( !function_exists( 'profeedwp_get_refresh_capability' ) ) {
    function profeedwp_get_refresh_capability() {
        return apply_filters( 'profeedwp_refresh_capability', 'manage_options' );
    }

}
if ( !function_exists( 'profeedwp_add_plugin_action_links' ) ) {
    function profeedwp_add_plugin_action_links(  $links  ) {
        if ( current_user_can( profeedwp_get_admin_capability() ) ) {
            $links['profeedwp_settings'] = sprintf( '<a href="%1$s">%2$s</a>', esc_url( admin_url( 'options-general.php?page=profeedwp-admin' ) ), esc_html__( 'Settings', 'profeed' ) );
        }
        return $links;
    }

}
add_filter( 'plugin_action_links_' . plugin_basename( __FILE__ ), 'profeedwp_add_plugin_action_links' );
if ( !function_exists( 'profeedwp_render_admin_page' ) ) {
    function profeedwp_render_admin_page() {
        if ( !current_user_can( profeedwp_get_admin_capability() ) ) {
            wp_die( esc_html__( 'Sorry, you are not allowed to access this page.', 'profeed' ) );
        }
        ?>
		<div class="wrap">
			<h1><?php 
        esc_html_e( 'ProFeed', 'profeed' );
        ?></h1>

			<div class="card">
				<h2><?php 
        esc_html_e( 'Settings', 'profeed' );
        ?></h2>
				<form method="post" action="<?php 
        echo esc_url( admin_url( 'admin-post.php' ) );
        ?>">
					<input type="hidden" name="action" value="profeedwp_save_render_settings">
					<?php 
        wp_nonce_field( 'profeedwp_render_settings' );
        ?>
					<p><label><input type="checkbox" name="profeedwp_server_render_enabled" value="1" <?php 
        checked( profeedwp_server_render_enabled() );
        ?>> <?php 
        esc_html_e( 'Show cached feeds immediately', 'profeed' );
        ?></label></p>
					<p class="description"><?php 
        esc_html_e( 'Include cached posts when the page loads. Turn this off to load feeds in the browser. Clear your page cache after changing this setting.', 'profeed' );
        ?></p>
					<?php 
        submit_button();
        ?>
				</form>
				<p><?php 
        esc_html_e( 'ProFeed displays posts from LinkedIn Company and Showcase Pages through the local WordPress REST proxy and transient cache. LinkedIn School Pages are not supported yet.', 'profeed' );
        ?></p>
				<p><a href="<?php 
        echo esc_url( 'https://profeedwp.com/' );
        ?>" target="_blank" rel="noopener noreferrer"><?php 
        esc_html_e( 'Visit ProFeedWP.com', 'profeed' );
        ?></a></p>
			</div>

			<?php 
        if ( profeedwp_should_show_pro_marketing() ) {
            ?>
				<div class="card">
					<h2><?php 
            esc_html_e( 'ProFeed Pro', 'profeed' );
            ?></h2>
					<p><?php 
            esc_html_e( 'Need more layouts, multiple feeds, faster refreshes, advanced styling, or agency workflows? ProFeed Pro adds more themes, custom colors, font sizing, border radius, spacing controls, and priority support.', 'profeed' );
            ?></p>
					<p>
						<a class="button button-secondary" href="<?php 
            echo esc_url( PROFEEDWP_PRO_FEATURES_URL );
            ?>" target="_blank" rel="noopener noreferrer">
							<?php 
            esc_html_e( 'View Pro features', 'profeed' );
            ?>
						</a>
					</p>
				</div>
			<?php 
        }
        ?>

			<div class="card">
				<h2><?php 
        esc_html_e( 'Force Refresh Feed', 'profeed' );
        ?></h2>
				<p><?php 
        esc_html_e( 'Use this button to refresh the LinkedIn feed cache and fetch the latest posts.', 'profeed' );
        ?></p>

				<form id="profeedwp-refresh-form">
					<table class="form-table">
						<tr>
							<th scope="row"><label for="company_url"><?php 
        esc_html_e( 'LinkedIn Page URL', 'profeed' );
        ?></label></th>
							<td>
								<input type="url" id="company_url" name="company_url" value="" class="regular-text" placeholder="https://www.linkedin.com/company/your-company" required />
								<p class="description"><?php 
        esc_html_e( 'Enter a LinkedIn Company or Showcase Page URL to refresh. School Pages are not supported yet.', 'profeed' );
        ?></p>
							</td>
						</tr>
					</table>

					<p class="submit">
						<button type="submit" id="refresh-profeedwp-btn" class="button button-primary" <?php 
        disabled( !current_user_can( profeedwp_get_refresh_capability() ) );
        ?>>
							<?php 
        esc_html_e( 'Force Refresh LinkedIn Feed', 'profeed' );
        ?>
						</button>
						<span id="refresh-spinner" class="spinner" style="display: none;"></span>
					</p>
				</form>

				<div id="refresh-result" style="margin-top: 20px;"></div>
			</div>
		</div>
		<?php 
    }

}
if ( !function_exists( 'profeedwp_register_admin_menu' ) ) {
    function profeedwp_register_admin_menu() {
        add_options_page(
            'ProFeed',
            'ProFeed',
            profeedwp_get_admin_capability(),
            'profeedwp-admin',
            'profeedwp_render_admin_page'
        );
    }

}
add_action( 'admin_menu', 'profeedwp_register_admin_menu', 1 );
if ( !function_exists( 'profeedwp_plugin_info_sections' ) ) {
    function profeedwp_plugin_info_sections() {
        return array(
            'description' => '<p>ProFeedWP lets you display posts from a LinkedIn Company or Showcase Page on any WordPress site with a Gutenberg block or shortcode. LinkedIn School Pages are not supported yet.</p>
<p>New Free sites can show up to 5 posts per feed. Sites that fetched a feed before this change keep their original 6-post limit. Pro supports up to 99 posts per feed.</p>
<h3>Features</h3>
<ul>
<li>One LinkedIn Company or Showcase feed with up to 5 posts on new Free sites</li>
<li>Responsive Gutenberg block</li>
<li>Shortcode support for Classic Editor and popular page builders</li>
<li>Grid and list layouts</li>
<li>Default, Minimal, Barebone, and Social themes</li>
<li>Basic styling controls for images, dates, text, columns, and image aspect ratio</li>
<li>Automatic feed refresh about every 12 hours</li>
<li>Local feed caching through WordPress transients</li>
</ul>',
            'changelog'   => '<h4>1.7.0</h4>
<ul>
<li>New blocks start with the Social theme, compact cards, shorter excerpts and responsive columns.</li>
<li>Pro carousels support arrows, dots or no navigation. Card design controls live in the WordPress Styles tab.</li>
<li>Improve card heights, image placement, text wrapping and footer alignment in the editor and on published pages.</li>
<li>New Free sites can show up to five posts per feed. Sites that already fetched a feed keep their original six-post limit. Pro supports up to 99 posts per feed.</li>
</ul>
<h4>1.6.22</h4><ul><li>Add Dutch, French, German, Italian, Spanish, and Swedish translations and expand translation coverage in the editor and feeds.</li></ul><h4>1.6.21</h4>
<ul>
<li>Preview Pro themes in the Free block editor without changing your active theme.</li>
<li>Add optional navigation arrows to the Pro Carousel layout.</li>
</ul>
<h4>1.6.20</h4>
<ul>
<li>Fix the Settings page Force Refresh button and restore its authenticated refresh handler.</li>
<li>Let manual refresh revalidate all cached variants of a LinkedIn Page, including older cache entries, while keeping posts visible.</li>
<li>Prevent stalled background jobs from holding worker locks, retain retry backoff after failures, and refresh the WordPress cache even during an upstream refresh cooldown.</li>
</ul>
<h4>1.6.19</h4>
<ul>
<li>Add a Show LinkedIn Logo block toggle and show_linkedin_logo shortcode option in Free and Pro, preserving existing theme defaults.</li>
<li>Place enabled logos at the bottom right, opposite the date, in Default, Barebone, Gallery, and Vibrant.</li>
<li>Recover stale feeds when background refreshes cannot run, with improved refresh locking and retry backoff while keeping cached posts visible.</li>
</ul>
<h4>1.6.18</h4>
<ul>
<li>Fix inspector font sizes across all themes, including Default, Fan, and Flip.</li>
<li>Preserve CSS units and responsive theme presets when saving and reopening blocks.</li>
<li>Apply saved typography to cached and browser-rendered feeds, including existing blocks, and honor shortcode font sizes.</li>
</ul>
<h4>1.6.17</h4>
<ul>
<li>Add Portrait (4:5) to the block and shortcode image aspect-ratio choices in Free and Pro.</li>
<li>Add the Pro-only Fan theme: up to six image cards with click-to-flip post text and a swipeable row on narrow screens.</li>
<li>Add the Pro-only Flip theme: hover-to-flip image cards across grid, list, carousel, and masonry, with touch and keyboard controls.</li>
<li>Show full post text, LinkedIn links, and accessible static cached content in both themes.</li>
<li>Verified compatibility with WordPress 7.1.4.</li>
</ul>
<h4>1.6.16</h4>
<ul>
<li>Fix excessive minimum card heights in the default theme when list layout uses an image aspect ratio.</li>
<li>Clarify shortcode options for horizontal lists and desktop column counts.</li>
</ul>
<h4>1.6.15</h4>
<ul>
<li>Display locally cached feed posts in the initial page HTML without waiting for an API request.</li>
<li>Keep existing posts visible during background refreshes and temporary feed errors.</li>
<li>Add a setting to restore browser loading without changing existing blocks or cached feeds.</li>
<li>Verified compatibility with WordPress 7.1.3.</li>
</ul>
<h4>1.6.14</h4>
<ul>
<li>Fixed a block recovery prompt when inserting the included LinkedIn feed patterns.</li>
<li>Updated WordPress compatibility information to 7.1.2.</li>
</ul>
<h4>1.6.13</h4>
<ul>
<li>Temporarily disabled LinkedIn School Page inputs because LinkedIn does not reliably expose School feeds to anonymous server requests.</li>
<li>Clarified throughout the plugin that Company and Showcase Pages remain supported while School Pages are not supported yet.</li>
</ul>
<h4>1.6.12</h4>
<ul>
<li>Added initial LinkedIn School Page URL handling and feed-card parsing.</li>
<li>Improved LinkedIn Page URL normalization and author-name fallbacks.</li>
</ul>
<h4>1.6.11</h4>
<ul>
<li>Verified compatibility with WordPress 7.1.</li>
</ul>
<h4>1.6.10</h4>
<ul>
<li>Fixed local REST requests on WordPress installs in a subdirectory.</li>
<li>Fixed incorrect slideshows appearing on some shared-link posts.</li>
</ul>
<h4>1.6.9</h4>
<ul>
<li>Updated the default ProFeedWP API endpoint to the branded <code>api.profeedwp.com</code> domain.</li>
</ul>
<h4>1.6.8</h4>
<ul>
<li>Updated the free feature set to one feed, up to 6 posts, grid/list layouts, four themes, image aspect ratio, block and shortcode support, and automatic refresh about every 12 hours.</li>
<li>Refined Pro upgrade messaging for layouts, multiple feeds, faster refreshes, advanced styling, and agency use.</li>
</ul>
<h4>1.6.7</h4>
<ul>
<li>Added modest Pro feature links in the settings page and block editor for free installs.</li>
<li>Improved WordPress.org title and search metadata.</li>
</ul>
<h4>1.6.6</h4>
<ul>
<li>Improved manual refresh compatibility for WordPress.org review.</li>
<li>Expanded external service disclosure for public package review.</li>
</ul>
<h4>1.6.5</h4>
<ul>
<li>Updated public package metadata and external service disclosure for WordPress.org review.</li>
<li>Standardized local feed cache timing for all installs.</li>
</ul>
<h4>1.6.4</h4>
<ul>
<li>Prepared the free package for WordPress.org review.</li>
<li>Improved package compatibility checks, admin refresh handling, and public release metadata.</li>
</ul>
<h4>1.6.3</h4>
<ul>
<li>Improved feed loading by serving the last cached feed immediately while stale cache refreshes in the background.</li>
<li>Kept existing cached feed content available after manual refreshes so visitors do not wait for upstream refresh work.</li>
</ul>
<h4>1.6.2</h4>
<ul>
<li>Improved admin refresh handling so refresh cooldown responses show a clear wait message.</li>
<li>Kept the existing feed visible when refresh cooldown or temporary feed errors occur.</li>
<li>Restored video thumbnail play overlays and cover sizing for posts rendered through the media carousel path.</li>
<li>Improved post media rendering for LinkedIn posts with multiple images.</li>
</ul>
<h4>1.6.0</h4>
<ul>
<li>Added <code>[profeedwp]</code> shortcode support for Classic Editor, Avada, widgets, and templates that run <code>do_shortcode</code>.</li>
<li>Improved shortcode asset loading so frontend styles and scripts are available when no Gutenberg block is present.</li>
<li>Added block compatibility for older saved content that stored responsive column CSS variables with <code>px</code> units.</li>
</ul>
<h4>1.5.0</h4>
<ul>
<li>Added the Social block style with a LinkedIn-style avatar header, post text, post media, and engagement details.</li>
<li>Added support for backend-provided company avatars via <code>company_avatar_url</code>.</li>
<li>Added support for API <code>media_items</code>, including post-level image carousels and <code>image_url</code> fallback.</li>
</ul>
<h4>1.4.25</h4>
<ul>
<li>Updated free package metadata for WordPress.org compatibility.</li>
</ul>
<h4>1.4.24</h4>
<ul>
<li>Improved LinkedIn company URL normalization in the local REST proxy.</li>
</ul>
<h4>1.4.23</h4>
<ul>
<li>Improved compatibility for stored account data during package updates.</li>
</ul>
<h4>1.4.22</h4>
<ul>
<li>Improved compatibility for existing account data during package updates.</li>
</ul>
<h4>1.4.21</h4>
<ul>
<li>Improved LinkedIn company URL handling for feed requests.</li>
<li>Improved local feed caching through the WordPress REST proxy.</li>
<li>Improved WordPress.org compatibility, including bundled frontend assets and clearer external service disclosure.</li>
<li>Improved settings and refresh permissions for site administrators.</li>
</ul>
<h4>1.3.7</h4>
<ul>
<li>Security update.</li>
</ul>',
            'faq'         => '<h4>Do I need a LinkedIn API key?</h4>
<p>No. The plugin retrieves public LinkedIn Page posts via the ProFeedWP external service and does not require you to configure LinkedIn API credentials.</p>
<h4>Can I show LinkedIn School Pages?</h4>
<p>Not yet. LinkedIn does not reliably expose School Page feeds to anonymous server requests, so ProFeed currently rejects School Page URLs instead of displaying an empty feed.</p>
<h4>Does the plugin cache feed responses locally?</h4>
<p>Yes. Feed requests are proxied through WordPress and cached with transients.</p>
<h4>Can I use a shortcode?</h4>
<p>Yes. Use <code>[profeedwp]</code> in the Classic Editor, widgets, templates, and builders that run WordPress shortcodes.</p>',
        );
    }

}
if ( !function_exists( 'profeedwp_plugin_info_fallback' ) ) {
    function profeedwp_plugin_info_fallback(  $data, $action, $args  ) {
        if ( 'plugin_information' !== $action || !is_object( $args ) || empty( $args->slug ) ) {
            return $data;
        }
        if ( !in_array( $args->slug, array('profeedwp', 'profeed'), true ) || !is_object( $data ) ) {
            return $data;
        }
        $description = '';
        if ( isset( $data->sections ) && is_array( $data->sections ) && isset( $data->sections['description'] ) ) {
            $description = (string) $data->sections['description'];
        }
        $has_freemius_fallback = '' === trim( $description ) || 0 === strpos( $description, 'Upgrade ' ) && false !== strpos( $description, ' to latest.' );
        if ( !$has_freemius_fallback ) {
            return $data;
        }
        $data->name = 'ProFeed';
        $data->author = 'ProFeed Team';
        $data->requires = '5.8';
        $data->requires_php = '7.0';
        $data->tested = '7.1.5';
        $data->sections = profeedwp_plugin_info_sections();
        return $data;
    }

}
add_filter(
    'plugins_api',
    'profeedwp_plugin_info_fallback',
    20,
    3
);
if ( !function_exists( 'profeedwp_get_client_settings' ) ) {
    function profeedwp_get_client_settings() {
        $block = WP_Block_Type_Registry::get_instance()->get_registered( 'profeedwp/profeedwp' );
        return array(
            'blockMetadata'       => ( $block ? array(
                'title'       => $block->title,
                'description' => $block->description,
                'keywords'    => $block->keywords,
            ) : array() ),
            'version'             => PROFEEDWP_VERSION,
            'isPremiumPackage'    => profeedwp_is_premium_package(),
            'postLimit'           => profeedwp_get_post_limit(),
            'serverRenderEnabled' => profeedwp_server_render_enabled(),
            'flipLabels'          => array(
                'imageAlt' => __( 'LinkedIn post', 'profeed' ),
                'open'     => __( 'Read LinkedIn post', 'profeed' ),
                'link'     => __( 'View on LinkedIn', 'profeed' ),
                'empty'    => __( 'No post text available.', 'profeed' ),
                'text'     => __( 'LinkedIn post text', 'profeed' ),
            ),
            'feedLabels'          => array(
                'loading'         => __( 'Loading LinkedIn posts...', 'profeed' ),
                'empty'           => __( 'No LinkedIn posts found for this company.', 'profeed' ),
                'emptyWithImages' => __( 'No LinkedIn posts with images found.', 'profeed' ),
                'updating'        => __( 'The LinkedIn feed is updating. Please check back shortly.', 'profeed' ),
                'unavailable'     => __( 'Our LinkedIn feed is currently unavailable.', 'profeed' ),
                'imageAlt'        => __( 'LinkedIn post', 'profeed' ),
                'previousImage'   => __( 'Previous image', 'profeed' ),
                'nextImage'       => __( 'Next image', 'profeed' ),
                'page'            => __( 'LinkedIn page', 'profeed' ),
                'likes'           => __( 'Likes', 'profeed' ),
                'comments'        => __( 'Comments', 'profeed' ),
                'invalidDate'     => __( 'Invalid date', 'profeed' ),
            ),
            'carouselLabels'      => array(
                'previous' => __( 'Previous post', 'profeed' ),
                'next'     => __( 'Next post', 'profeed' ),
                'position' => __( 'Go to carousel position %1$d of %2$d', 'profeed' ),
            ),
            'showProMarketing'    => profeedwp_should_show_pro_marketing(),
            'proFeaturesUrl'      => PROFEEDWP_PRO_FEATURES_URL,
            'themePreviewBaseUrl' => PROFEEDWP_PLUGIN_URL . 'assets/img/theme-previews/',
            'restBaseUrl'         => rest_url( 'profeedwp/v1/' ),
            'feedSmartUrl'        => rest_url( 'profeedwp/v1/linkedin/company-posts/smart' ),
        );
    }

}
if ( !function_exists( 'profeedwp_get_client_settings_script' ) ) {
    function profeedwp_get_client_settings_script() {
        return 'window.profeedwpSettings = ' . wp_json_encode( profeedwp_get_client_settings() ) . ';';
    }

}
if ( !function_exists( 'profeedwp_enqueue_client_settings' ) ) {
    function profeedwp_enqueue_client_settings() {
        if ( !wp_script_is( 'profeedwp-settings', 'registered' ) ) {
            wp_register_script(
                'profeedwp-settings',
                false,
                array(),
                PROFEEDWP_VERSION,
                false
            );
        }
        wp_enqueue_script( 'profeedwp-settings' );
        wp_add_inline_script( 'profeedwp-settings', profeedwp_get_client_settings_script(), 'before' );
    }

}
add_action( 'enqueue_block_editor_assets', function () {
    profeedwp_enqueue_client_settings();
    wp_add_inline_script( 'profeedwp-profeedwp-editor-script', profeedwp_get_client_settings_script(), 'before' );
}, 1 );
add_action( 'wp_enqueue_scripts', function () {
    profeedwp_enqueue_client_settings();
    wp_add_inline_script( 'profeedwp-profeedwp-view-script', profeedwp_get_client_settings_script(), 'before' );
}, 1 );
// Load includes early so their hooks register before 'init'
$profeedwp_inc_index_file = PROFEEDWP_PLUGIN_PATH . 'includes/index.php';
if ( file_exists( $profeedwp_inc_index_file ) ) {
    include_once $profeedwp_inc_index_file;
}
// Register translations bundled with Pro before WordPress translates block metadata and patterns.
add_action( 'init', function () {
    $languages_dir = PROFEEDWP_PLUGIN_PATH . 'languages';
    if ( !is_dir( $languages_dir ) ) {
        return;
    }
    // The bundled catalog also covers labels missing from older WordPress.org packs.
    add_filter(
        'load_textdomain_mofile',
        function ( $mofile, $domain ) use($languages_dir) {
            if ( 'profeed' !== $domain ) {
                return $mofile;
            }
            $bundled_file = $languages_dir . '/' . basename( $mofile );
            return ( is_readable( $bundled_file ) ? $bundled_file : $mofile );
        },
        10,
        2
    );
    load_plugin_textdomain( 'profeed', false, dirname( plugin_basename( __FILE__ ) ) . '/languages' );
}, 0 );
/** Initialize the plugin */
add_action( 'init', function () {
    $DIR = untrailingslashit( plugin_dir_path( __FILE__ ) );
    $block_dir = "{$DIR}/build/blocks/profeedwp";
    if ( file_exists( $block_dir . '/block.json' ) && is_readable( $block_dir . '/block.json' ) ) {
        $block = register_block_type( $block_dir, array(
            'render_callback' => 'profeedwp_render_block',
        ) );
        $languages_dir = PROFEEDWP_PLUGIN_PATH . 'languages';
        if ( $block && is_dir( $languages_dir ) ) {
            wp_set_script_translations( 'profeedwp-profeedwp-editor-script', 'profeed', $languages_dir );
        }
    } else {
        // Show admin notice if build files are missing
        add_action( 'admin_notices', function () {
            echo '<div class="notice notice-error is-dismissible"><p>';
            esc_html_e( 'ProFeed requires files to be built. Run <code>npm install</code> to install dependencies, <code>npm run build</code> to build the files or <code>npm start</code> to build the files and watch for changes.', 'profeed' );
            echo '</p></div>';
        } );
    }
} );
/** Handle plugin activation */
register_activation_hook( __FILE__, function () {
    // Flush rewrite rules
    flush_rewrite_rules();
} );
/** Handle plugin deactivation */
register_deactivation_hook( __FILE__, function () {
    // Flush rewrite rules
    flush_rewrite_rules();
} );