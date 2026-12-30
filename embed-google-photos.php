<?php
/**
 * Plugin Name: Gallery for Google Photos – share your albums right on your site
 * Description: Embed stunning Google Photos galleries directly into your WordPress site with Gallery for Google Photos.
 * Version: 1.6.0
 * Plugin URI: https://bplugins.com/products/embed-google-photos/
 * Author: bPlugins
 * Author URI: https://bplugins.com/
 * License: GPLv3 or later
 * License URI: https://www.gnu.org/licenses/gpl-3.0.txt
 * Text Domain: embed-google-photos
 * Requires at least: 6.6
 * Requires PHP: 7.4
 */

// ABS PATH
if (!defined('ABSPATH')) {exit;}

// Gallery for Google Photos Pro is a separate plugin that loads before this one and has everything
// this one has. While Pro is loaded, this plugin stands aside, so the two never clash.
if (function_exists('bpgpb_fs')) {
    return;
}

// On a network, network-active plugins load first: there, stand aside on each site where Pro is active.
if (is_multisite() && isset(((array) get_site_option('active_sitewide_plugins', []))[plugin_basename(__FILE__)])) {
    foreach ((array) get_option('active_plugins', []) as $bpgpb_active) {
        if (is_string($bpgpb_active) && 'embed-google-photos.php' === basename($bpgpb_active) && plugin_basename(__FILE__) !== $bpgpb_active && file_exists(dirname(__DIR__) . '/' . $bpgpb_active)) {
            return;
        }
    }
}

define('BPGPB_PLUGIN_VERSION', '1.6.0');
define('BPGPB_PLUGIN_FILE', __FILE__);
define('BPGPB_DIR_URL', plugin_dir_url(__FILE__));
define('BPGPB_DIR_PATH', plugin_dir_path(__FILE__));
define('BPGPB_ASSETS_DIR', BPGPB_DIR_URL . 'assets/');
// Documentation — kept in sync with src/admin/utils/data.js.
define('BPGPB_DOCS_URL', 'https://bplugins.com/docs/embed-google-photos/getting-started/');
define('BPGPB_AUTH_DOCS_URL', BPGPB_DOCS_URL . '#google-authorization');

// Keep classes and functions out of this file: PHP declares them before the return above runs, and Pro
// has the same class names, so both plugins together would stop with a fatal error.
require_once BPGPB_DIR_PATH . 'includes/pro-handover.php';
require_once BPGPB_DIR_PATH . 'includes/plugin.php';

bpgpb_Embed_Google_Photos::get_instance();
