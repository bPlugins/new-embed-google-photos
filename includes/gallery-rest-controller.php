<?php
// ABS PATH
if (!defined('ABSPATH')) {exit;}

/**
 * The galleries' REST routes, for the block editor only. Galleries are not public posts, but WordPress lets
 * anyone read the published posts of every type in the REST API; here reading takes a user who can edit posts.
 * Visitors see a gallery only where its shortcode is placed, and that does not use REST.
 */
class Bpgpb_Gallery_REST_Controller extends WP_REST_Posts_Controller
{
    public function get_items_permissions_check($request)
    {
        $allowed = $this->check_reader();
        return is_wp_error($allowed) ? $allowed : parent::get_items_permissions_check($request);
    }

    public function get_item_permissions_check($request)
    {
        $allowed = $this->check_reader();
        return is_wp_error($allowed) ? $allowed : parent::get_item_permissions_check($request);
    }

    private function check_reader()
    {
        if (current_user_can('edit_posts')) {
            return true;
        }
        return new WP_Error('rest_forbidden', __('Sorry, you are not allowed to view galleries.', 'embed-google-photos'), ['status' => rest_authorization_required_code()]);
    }
}
