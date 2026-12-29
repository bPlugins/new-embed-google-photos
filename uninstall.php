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

foreach (get_plugins() as $bpgpb_file => $bpgpb_data) {
    if (WP_UNINSTALL_PLUGIN !== $bpgpb_file && isset($bpgpb_data['TextDomain']) && 'embed-google-photos' === $bpgpb_data['TextDomain']) {
        return;
    }
}

/**
 * Delete this plugin's own data on the current site, if the site opted in.
 */
function bpgpb_uninstall_cleanup() {
    if (!get_option('bpgpb_delete_data', false)) {
        return;
    }

    delete_option('bpgpb-google-photos');
    delete_option('bpgpb_auth_info');
    delete_option('bpgpb_options');
    delete_option('bpgpbFavoritesTemplates');
    delete_option('bpgpb_activation_redirect');
    delete_option('bpgpb_delete_data');
    delete_transient('bpgpb_expireTime');
    delete_transient('bpgpb_refresh_failed');
    delete_metadata('user', 0, 'bpgpb_whats_new_seen', '', true);
    // The Template Library's favorites: each user's own (the shared list earlier versions kept is the option above).
    delete_metadata('user', 0, 'bpgpb_favorite_templates', '', true);
}

if (is_multisite()) {
    $bpgpb_site_ids = get_sites(['fields' => 'ids', 'number' => 0]);
    foreach ($bpgpb_site_ids as $bpgpb_site_id) {
        switch_to_blog($bpgpb_site_id);
        bpgpb_uninstall_cleanup();
        restore_current_blog();
    }
} else {
    bpgpb_uninstall_cleanup();
}
