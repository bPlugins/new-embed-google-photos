<?php
/**
 * Modern React dashboard, mounted on a submenu of the gallery post type.
 */

if (!defined('ABSPATH')) {
    exit;
}

if (!class_exists('bpgpb_Admin_Menu')) {

    class bpgpb_Admin_Menu {

        private $page_hook = '';

        // Help & Demos page slug.
        const PAGE_SLUG = 'bpgpb-help';

        const POST_TYPE = 'bpgpb_gallery';

        // Off unless an administrator turns it on: uninstalling then removes the plugin's settings and Google credentials.
        const DELETE_DATA_OPTION = 'bpgpb_delete_data';

        public function __construct() {
            add_action('admin_enqueue_scripts', [$this, 'adminEnqueueScripts']);
            add_action('admin_menu', [$this, 'adminMenu']);
            // On admin_menu, not admin_init: WordPress 7.2+ stops an unregistered page slug with a 404 before admin_init runs.
            add_action('admin_menu', [$this, 'redirectOldMenuSlugs'], 999);
            add_action('admin_init', [$this, 'registerSettings']);
        }

        public function registerSettings() {
            register_setting('bpgpb_settings', self::DELETE_DATA_OPTION, [
                'type'              => 'boolean',
                'default'           => false,
                'sanitize_callback' => 'rest_sanitize_boolean',
            ]);

            add_settings_section('bpgpb_uninstall', __('Uninstall', 'embed-google-photos'), '__return_false', 'bpgpb-settings');

            add_settings_field(
                self::DELETE_DATA_OPTION,
                __('Delete data on uninstall', 'embed-google-photos'),
                [$this, 'deleteDataField'],
                'bpgpb-settings',
                'bpgpb_uninstall'
            );
        }

        public function deleteDataField() {
            printf(
                '<label><input type="checkbox" name="%1$s" value="1" %2$s /> %3$s</label><p class="description">%4$s</p>',
                esc_attr(self::DELETE_DATA_OPTION),
                checked((bool) get_option(self::DELETE_DATA_OPTION, false), true, false),
                esc_html__('Remove this plugin\'s settings and saved Google credentials when the plugin is deleted.', 'embed-google-photos'),
                esc_html__('Off by default. Your galleries and the photos in your Media Library are never deleted. Nothing is deleted while Gallery for Google Photos Pro is installed, because it uses the same settings.', 'embed-google-photos')
            );
        }

        public function settingsPage() {
            if (!current_user_can('manage_options')) {
                return;
            }
            echo '<div class="wrap"><h1>' . esc_html__('Gallery for Google Photos Settings', 'embed-google-photos') . '</h1><form method="post" action="options.php">';
            settings_fields('bpgpb_settings');
            do_settings_sections('bpgpb-settings');
            submit_button();
            echo '</form></div>';
        }

        public function redirectOldMenuSlugs() {
            // phpcs:ignore WordPress.Security.NonceVerification.Recommended -- read-only redirect of an old menu slug; nothing is saved.
            $page = isset($_GET['page']) ? sanitize_key(wp_unslash($_GET['page'])) : '';
            if (is_admin() && $page) {
                global $pagenow;
                $help = admin_url('edit.php?post_type=' . self::POST_TYPE . '&page=' . self::PAGE_SLUG);
                if ($pagenow === 'admin.php' && in_array($page, ['wp-google-photos', 'wp-google-photos-pro', 'wp-google-photos-account', self::PAGE_SLUG], true)) {
                    wp_safe_redirect($help);
                    exit;
                }
                // Help & Demos was registered as wp-google-photos (and bpgpb-dashboard before that); old bookmarks and links land on the new page.
                if ($pagenow === 'edit.php' && in_array($page, ['wp-google-photos', 'bpgpb-dashboard'], true)) {
                    wp_safe_redirect($help);
                    exit;
                }
            }
        }

        public function adminEnqueueScripts($hook) {
            // Only load the dashboard bundle on this plugin's own admin page.
            if ($hook !== $this->page_hook) {
                return;
            }

            $asset_path = BPGPB_DIR_PATH . 'build/admin-dashboard.asset.php';
            $asset = file_exists($asset_path)
                ? require $asset_path
                : ['dependencies' => [], 'version' => BPGPB_PLUGIN_VERSION];

            wp_enqueue_style(
                'bpgpb-admin-dashboard',
                BPGPB_DIR_URL . 'build/admin-dashboard.css',
                [],
                $asset['version']
            );
            wp_enqueue_script(
                'bpgpb-admin-dashboard',
                BPGPB_DIR_URL . 'build/admin-dashboard.js',
                $asset['dependencies'],
                $asset['version'],
                true
            );
            wp_set_script_translations('bpgpb-admin-dashboard', 'embed-google-photos', BPGPB_DIR_PATH . 'languages');
        }

        public function adminMenu() {
            $this->page_hook = add_submenu_page(
                'edit.php?post_type=bpgpb_gallery',
                __('Help & Demos', 'embed-google-photos'),
                __('Help & Demos', 'embed-google-photos'),
                'manage_options',
                self::PAGE_SLUG,
                [$this, 'dashboardPage']
            );

            add_submenu_page(
                'edit.php?post_type=bpgpb_gallery',
                __('Settings', 'embed-google-photos'),
                __('Settings', 'embed-google-photos'),
                'manage_options',
                'bpgpb-settings',
                [$this, 'settingsPage']
            );
        }

        public function dashboardPage() {
            printf(
                '<div id="bpgpbDashboard" data-info="%s"></div>',
                esc_attr(wp_json_encode([
                    'version'  => BPGPB_PLUGIN_VERSION,
                    'adminUrl' => admin_url(),
                    // The dashboard's pictures ship with the plugin, so the page loads nothing from other sites.
                    'imagesUrl' => BPGPB_ASSETS_DIR . 'images/',
                ]))
            );
        }
    }

    new bpgpb_Admin_Menu();
}
