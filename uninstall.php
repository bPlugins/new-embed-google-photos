<?php
/**
 * Gallery For Google Photos – uninstall.
 *
 * Deletes nothing unless an administrator turned on "Delete data on uninstall"
 * (Gallery for Google Photos > Settings). Galleries and Media Library files are never
 * deleted. While Gallery for Google Photos Pro (same text domain) is installed,
 * nothing is deleted at all, because Pro uses the same settings.
 *
 * @package embed-google-photos
 */

if (!defined('WP_UNINSTALL_PLUGIN')) {
    exit;
}

if (!function_exists('get_plugins')) {
    require_once ABSPATH . 'wp-admin/includes/plugin.php';
}

// This copy is named by its own file: in a bulk delete, WP_UNINSTALL_PLUGIN still names the first plugin deleted.
// get_plugins() is cached for the whole bulk delete, so a copy deleted a moment ago is recognized by its missing file.
$bpgpb_own_file = plugin_basename(__DIR__ . '/embed-google-photos.php');
foreach (get_plugins() as $bpgpb_file => $bpgpb_data) {
    if ($bpgpb_own_file !== $bpgpb_file && isset($bpgpb_data['TextDomain']) && 'embed-google-photos' === $bpgpb_data['TextDomain'] && !is_wp_error(validate_plugin($bpgpb_file))) {
        return;
    }
}

// Deletes this plugin's own data on the current site, if the site opted in; returns whether it did. A closure, because a named function
// would be declared twice, a fatal error, when two copies are deleted in one bulk action.
$bpgpb_cleanup = static function () {
    if (!get_option('bpgpb_delete_data', false)) {
        return false;
    }

    delete_option('bpgpb-google-photos');
    delete_option('bpgpb_auth_info');
    delete_option('bpgpb_options');
    delete_option('bpgpbFavoritesTemplates');
    // Not written any more; earlier versions may have left them.
    delete_option('bpgpb_activation_redirect');
    delete_option('wp-google-photos-redirect');
    delete_option('bbb_access_token'); // Versions 1.0.1 to 1.0.8.
    delete_option('bpgpb_delete_data');
    delete_transient('bpgpb_expireTime');
    delete_transient('bpgpb_refresh_failed');
    return true;
};

$bpgpb_all_opted_in = true;

if (is_multisite()) {
    $bpgpb_site_ids = get_sites(['fields' => 'ids', 'number' => 0]);
    foreach ($bpgpb_site_ids as $bpgpb_site_id) {
        switch_to_blog($bpgpb_site_id);
        $bpgpb_all_opted_in = $bpgpb_cleanup() && $bpgpb_all_opted_in;
        restore_current_blog();
    }
} else {
    $bpgpb_all_opted_in = $bpgpb_cleanup();
}

// Users are shared by all sites of a network, so their data goes only when every site opted in.
if ($bpgpb_all_opted_in) {
    delete_metadata('user', 0, 'bpgpb_whats_new_seen', '', true);
    // The Template Library's favorites: each user's own (the shared list earlier versions kept is the option above).
    delete_metadata('user', 0, 'bpgpb_favorite_templates', '', true);
}
