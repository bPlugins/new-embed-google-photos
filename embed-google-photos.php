<?php
/**
 * Plugin Name: Gallery for Google Photos – share your albums right on your site
 * Description: Embed stunning Google Photos galleries directly into your WordPress site with the Google Photos Block plugin.
 * Version: 1.5.0
 * Plugin URI: https://bplugins.com/products/embed-google-photos/
 * Author: bPlugins
 * Author URI: https://bplugins.com/
 * License: GPLv3 or later
 * License URI: https://www.gnu.org/licenses/gpl-3.0.txt
 * Text Domain: embed-google-photos
 * Requires at least: 6.5
 * Requires PHP: 7.4
 */

// ABS PATH
if (!defined('ABSPATH')) {exit;}

// Gallery for Google Photos Pro is a separate plugin that loads before this one and has everything
// this one has. While Pro is loaded, this plugin stands aside, so the two never clash.
if (function_exists('bpgpb_fs')) {
    return;
}

/**
 * Pro calls bpgpb_fs()->set_basename() when it is activated while this plugin is
 * active (and skips its own code in that request). This stand-in answers that call
 * by deactivating this plugin, so the two never load together. It does nothing else.
 */
if (!class_exists('Bpgpb_Pro_Handover')) {
    final class Bpgpb_Pro_Handover {
        private $file;

        public function __construct($file) {
            $this->file = $file;
        }

        public function set_basename($is_premium, $file) {
            if (!$is_premium || plugin_basename($file) === plugin_basename($this->file)) {
                return;
            }
            if (!function_exists('deactivate_plugins')) {
                require_once ABSPATH . 'wp-admin/includes/plugin.php';
            }
            deactivate_plugins(plugin_basename($this->file), true);
        }

        public function can_use_premium_code() {
            return false;
        }
    }
}

if (!function_exists('bpgpb_fs')) {
    function bpgpb_fs() {
        static $handover = null;
        if (null === $handover) {
            $handover = new Bpgpb_Pro_Handover(__FILE__);
        }
        return $handover;
    }
}

if (!class_exists('bpgpb_Embed_Google_Photos')) {

class bpgpb_Embed_Google_Photos {
    public static $instance;

    private function __construct()
    {
        $this->load_classes();
        $this->constants_defined();

        add_action('init', [$this, 'onInit']);
        add_action('enqueue_block_editor_assets', [$this, 'enqueueTemplateLibrary']);
        add_filter('plugin_action_links_' . plugin_basename(__FILE__), [$this, 'pluginActionLinks']);
    }

    /**
     * Surface the documentation right where users look first — the Plugins screen.
     */
    public function pluginActionLinks($links) {
        $dashboard = sprintf(
            '<a href="%s">%s</a>',
            esc_url(admin_url('edit.php?post_type=bpgpb_gallery&page=wp-google-photos')),
            esc_html__('Dashboard', 'embed-google-photos')
        );

        $docs = sprintf(
            '<a href="%s" target="_blank" rel="noopener noreferrer">%s</a>',
            esc_url(BPGPB_DOCS_URL),
            esc_html__('Docs', 'embed-google-photos')
        );

        array_unshift($links, $dashboard, $docs);

        return $links;
    }

    public static function get_instance() {
        if(self::$instance) {
            return self::$instance;
        }

        self::$instance = new self();
        return self::$instance;
    }

    public function constants_defined() {
        // Constant
        define( 'BPGPB_PLUGIN_VERSION', '1.5.0' );
        define('BPGPB_ASSETS_DIR', plugin_dir_url(__FILE__) . 'assets/');
        define('BPGPB_DIR_URL', plugin_dir_url(__FILE__));
        define('BPGPB_DIR_PATH', plugin_dir_path(__FILE__));
        // Documentation — kept in sync with src/admin/utils/data.js.
        define('BPGPB_DOCS_URL', 'https://bplugins.com/docs/embed-google-photos/getting-started/');
        define('BPGPB_AUTH_DOCS_URL', BPGPB_DOCS_URL . '#google-authorization');
    }

    public function load_classes () {
        require_once plugin_dir_path(__FILE__) . 'includes/google-api.php';
        require_once plugin_dir_path(__FILE__) . 'includes/GooglePhotos.php';
        require_once plugin_dir_path(__FILE__) . 'includes/custom-post.php';
        require_once plugin_dir_path(__FILE__) . 'includes/album-link.php';
        require_once plugin_dir_path(__FILE__) . 'includes/admin-menu.php';
        require_once plugin_dir_path(__FILE__) . 'includes/templates.php';
    }

    public function onInit()
    {
        // All scripts, styles and the render.php are declared in build/block.json.
        register_block_type(__DIR__ . '/build'); // Register Block

        // Plyr's icon sprite and blank video ship in assets/plyr/, so nothing loads from cdn.plyr.io.
        $assetsUrl = 'window.bpgpbAssetsUrl = ' . wp_json_encode(BPGPB_ASSETS_DIR) . ';';
        wp_add_inline_script('bpgpb-google-photos-view-script', $assetsUrl, 'before');
        // The Google connection and adding photos save site settings, so the editor offers them to administrators only.
        wp_add_inline_script('bpgpb-google-photos-editor-script', $assetsUrl . ' window.bpgpbCanConnect = ' . wp_json_encode(current_user_can('manage_options')) . ';', 'before');

        wp_set_script_translations('bpgpb-google-photos-editor-script', 'embed-google-photos', plugin_dir_path(__FILE__) . 'languages'); // Translate
    }

    /**
     * Template Library button in the editor toolbar (src/template-library).
     * Loaded in the header: a footer script from this hook can miss the editor's print pass.
     */
    public function enqueueTemplateLibrary()
    {
        if (!current_user_can('edit_posts')) {
            return;
        }

        $assetFile = plugin_dir_path(__FILE__) . 'build/template-library.asset.php';

        if (!file_exists($assetFile)) {
            return;
        }

        $asset = require $assetFile;

        wp_enqueue_script(
            'bpgpb-template-library',
            plugin_dir_url(__FILE__) . 'build/template-library.js',
            array_merge($asset['dependencies'], ['wp-util']),
            $asset['version'],
            false
        );

        wp_enqueue_style(
            'bpgpb-template-library',
            plugin_dir_url(__FILE__) . 'build/template-library.css',
            [],
            $asset['version']
        );

        wp_set_script_translations('bpgpb-template-library', 'embed-google-photos', plugin_dir_path(__FILE__) . 'languages');

        // The AJAX nonce, and whether an administrator has connected the library
        // (nothing is requested from templates.bplugins.com before that).
        wp_add_inline_script(
            'bpgpb-template-library',
            'window.bpgpbTemplateLibrary = ' . wp_json_encode([
                'nonce'   => wp_create_nonce('bpgpb_template'),
                'consent' => [
                    'granted'  => class_exists('Bpgpb_Templates') && Bpgpb_Templates::has_consent(),
                    'canGrant' => current_user_can('manage_options'),
                ],
            ]) . ';',
            'before'
        );
    }
}
bpgpb_Embed_Google_Photos::get_instance();

}