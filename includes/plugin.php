<?php
// ABS PATH
if (!defined('ABSPATH')) {exit;}

class bpgpb_Embed_Google_Photos {
    public static $instance;

    private function __construct()
    {
        $this->load_classes();

        add_action('init', [$this, 'onInit']);
        add_action('enqueue_block_editor_assets', [$this, 'enqueueTemplateLibrary']);
        add_action('enqueue_block_editor_assets', [$this, 'enqueueSidebar']);
        add_filter('plugin_action_links_' . plugin_basename(BPGPB_PLUGIN_FILE), [$this, 'pluginActionLinks']);
    }

    /**
     * Surface the documentation right where users look first — the Plugins screen.
     */
    public function pluginActionLinks($links) {
        $dashboard = sprintf(
            '<a href="%s">%s</a>',
            esc_url(admin_url('edit.php?post_type=bpgpb_gallery&page=bpgpb-help')),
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

    public function load_classes () {
        require_once BPGPB_DIR_PATH . 'includes/google-api.php';
        require_once BPGPB_DIR_PATH . 'includes/GooglePhotos.php';
        require_once BPGPB_DIR_PATH . 'includes/gallery-rest-controller.php';
        require_once BPGPB_DIR_PATH . 'includes/custom-post.php';
        require_once BPGPB_DIR_PATH . 'includes/album-link.php';
        require_once BPGPB_DIR_PATH . 'includes/admin-menu.php';
        require_once BPGPB_DIR_PATH . 'includes/templates.php';
    }

    public function onInit()
    {
        // All scripts, styles and the render.php are declared in build/block.json.
        register_block_type(BPGPB_DIR_PATH . 'build'); // Register Block

        // Right-to-left sites get the -rtl.css files. WordPress looks for a ".min.css" name here, which these files do not have.
        foreach (['bpgpb-google-photos-style', 'bpgpb-google-photos-editor-style'] as $handle) {
            wp_style_add_data($handle, 'rtl', 'replace');
            wp_style_add_data($handle, 'suffix', '');
        }

        // Plyr's icon sprite and blank video ship in assets/plyr/, so nothing loads from cdn.plyr.io.
        $assetsUrl = 'window.bpgpbAssetsUrl = ' . wp_json_encode(BPGPB_ASSETS_DIR) . ';';
        wp_add_inline_script('bpgpb-google-photos-view-script', $assetsUrl, 'before');
        // The Google connection and adding photos save site settings, so the editor offers them to administrators only.
        wp_add_inline_script('bpgpb-google-photos-editor-script', $assetsUrl . ' window.bpgpbCanConnect = ' . wp_json_encode(current_user_can('manage_options')) . ';', 'before');

        wp_set_script_translations('bpgpb-google-photos-editor-script', 'embed-google-photos', BPGPB_DIR_PATH . 'languages'); // Translate
    }

    /**
     * The Google connection sidebar (src/sidebar.js): administrators only, on the post and site editors.
     * It needs wp-editor, which WordPress does not allow on the Widgets screen, so the block's own script leaves it out.
     */
    public function enqueueSidebar()
    {
        $screen    = function_exists('get_current_screen') ? get_current_screen() : null;
        $assetFile = BPGPB_DIR_PATH . 'build/sidebar.asset.php';

        if (!$screen || !in_array($screen->base, ['post', 'site-editor'], true) || !current_user_can('manage_options') || !file_exists($assetFile)) {
            return;
        }

        $asset = require $assetFile;

        wp_enqueue_script(
            'bpgpb-sidebar',
            BPGPB_DIR_URL . 'build/sidebar.js',
            array_merge($asset['dependencies'], ['wp-util', 'wp-api-request']),
            $asset['version'],
            true
        );

        wp_set_script_translations('bpgpb-sidebar', 'embed-google-photos', BPGPB_DIR_PATH . 'languages');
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

        $assetFile = BPGPB_DIR_PATH . 'build/template-library.asset.php';

        if (!file_exists($assetFile)) {
            return;
        }

        $asset = require $assetFile;

        wp_enqueue_script(
            'bpgpb-template-library',
            BPGPB_DIR_URL . 'build/template-library.js',
            array_merge($asset['dependencies'], ['wp-util']),
            $asset['version'],
            false
        );

        wp_enqueue_style(
            'bpgpb-template-library',
            BPGPB_DIR_URL . 'build/template-library.css',
            [],
            $asset['version']
        );
        wp_style_add_data('bpgpb-template-library', 'rtl', 'replace');

        wp_set_script_translations('bpgpb-template-library', 'embed-google-photos', BPGPB_DIR_PATH . 'languages');

        // The AJAX nonce, and whether an administrator has connected the library
        // (nothing is requested from templates.bplugins.com before that).
        wp_add_inline_script(
            'bpgpb-template-library',
            'window.bpgpbTemplateLibrary = ' . wp_json_encode([
                'nonce'   => wp_create_nonce('bpgpb_template'),
                'consent' => [
                    'granted'  => Bpgpb_Templates::has_consent(),
                    'canGrant' => current_user_can('manage_options'),
                ],
            ]) . ';',
            'before'
        );
    }
}
