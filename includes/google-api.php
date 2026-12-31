<?php
// ABS PATH
if (!defined('ABSPATH')) {exit;}

/**
 * Google Photos Picker API integration.
 *
 * The legacy Library API (photoslibrary.googleapis.com) was retired by Google on
 * 2025-03-31, so this plugin uses the Picker API: the admin picks photos in
 * Google's own UI, we import the picked images into the WordPress Media Library,
 * and the block renders those local images. All handlers are admin-only — the
 * OAuth token never reaches the browser.
 */
class Bpgpb_Google_Photos_API
{
    const PICKER_BASE = 'https://photospicker.googleapis.com/v1';

    // 100 items per page, so far more than the 2000 items one import takes.
    const MAX_PICKER_PAGES = 100;

    const MAX_REDIRECTS = 5;

    public function __construct()
    {
        // OAuth connect (admin enters their own Google credentials).
        add_action('wp_ajax_bpgpb_retrieve_refresh_token', [$this, 'retrieve_refresh_token']);
        // Editor connection check.
        add_action('wp_ajax_bpgpb_retrieve_access_token', [$this, 'bpgpb_retrieve_access_token']);
        // Picker flow: create session -> poll -> import.
        add_action('wp_ajax_bpgpb_create_picker_session', [$this, 'create_picker_session']);
        add_action('wp_ajax_bpgpb_poll_picker_session', [$this, 'poll_picker_session']);
        add_action('wp_ajax_bpgpb_import_picked_photos', [$this, 'import_picked_photos']);
    }

    /**
     * Guard: every handler requires an authenticated admin + a valid nonce.
     * Sends a JSON error and stops when the request is not allowed.
     */
    // Our own User-Agent: WordPress's default one would send the site's address to Google.
    public static function user_agent()
    {
        return 'GalleryForGooglePhotos/' . (defined('BPGPB_PLUGIN_VERSION') ? BPGPB_PLUGIN_VERSION : '1');
    }

    // One message for every failed request to Google; the details are logged only with WP_DEBUG.
    private static function fail_request($context, $detail = null)
    {
        if (defined('WP_DEBUG') && WP_DEBUG) {
            error_log('bpgpb ' . $context . ': ' . wp_json_encode($detail)); // phpcs:ignore WordPress.PHP.DevelopmentFunctions.error_log_error_log
        }
        wp_send_json_error(__('Could not reach Google Photos. Please try again in a moment.', 'embed-google-photos'));
    }

    // The import's own message. An object, because the editor shows only the `message` of an error.
    private static function fail_import($detail)
    {
        if (defined('WP_DEBUG') && WP_DEBUG) {
            error_log('bpgpb import: ' . wp_json_encode($detail)); // phpcs:ignore WordPress.PHP.DevelopmentFunctions.error_log_error_log
        }
        wp_send_json_error(['message' => __('The selected photos could not be imported. Please try again in a moment.', 'embed-google-photos')]);
    }

    private function verify_admin_request()
    {
        if (!current_user_can('manage_options')) {
            wp_send_json_error(__('Sorry, you are not allowed to do that.', 'embed-google-photos'));
        }
        if (!isset($_POST['nonce']) || !wp_verify_nonce(sanitize_text_field(wp_unslash($_POST['nonce'])), 'wp_rest')) {
            wp_send_json_error(__('This page is out of date. Please reload it and try again.', 'embed-google-photos'));
        }
    }

    /**
     * The Picker session ID from the request. Google's IDs are letters, digits, "-" and "_"; anything else is
     * refused, so the request can only name a session, never change the path of the Google address it goes into.
     */
    private static function picker_session_id()
    {
        // Nonce + capability already verified in verify_admin_request() by the caller.
        $session_id = isset($_POST['sessionId']) ? sanitize_text_field(wp_unslash($_POST['sessionId'])) : ''; // phpcs:ignore WordPress.Security.NonceVerification.Missing
        if (!self::is_session_id($session_id)) {
            wp_send_json_error(__('Could not start a Google Photos session.', 'embed-google-photos'));
        }
        return $session_id;
    }

    private static function is_session_id($session_id)
    {
        return is_string($session_id) && 1 === preg_match('/^[A-Za-z0-9_-]{1,256}$/D', $session_id);
    }

    /** The picker address from Google's answer. The editor opens it in a window, so only Google Photos over HTTPS is accepted. */
    private static function clean_picker_uri($uri)
    {
        return is_string($uri) && 0 === strpos($uri, 'https://photos.google.com/') ? esc_url_raw($uri, ['https']) : '';
    }

    /** A date from Google's answer: ISO 8601 (2026-12-24T10:20:30.123Z), otherwise empty. */
    private static function clean_date($date)
    {
        return is_string($date) && preg_match('/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{1,9})?(?:Z|[+-]\d{2}:\d{2})$/D', $date) ? $date : '';
    }

    /** A value from Google's answer that should be text. */
    private static function text($values, $key)
    {
        return is_array($values) && isset($values[$key]) && is_string($values[$key]) ? $values[$key] : '';
    }

    /** Get a fresh, valid access token from the server-side stored credentials. */
    private function get_access_token()
    {
        // Checked here too: versions before 1.6.0 stored Google's answer as it came.
        $token = Bpgpb_Google_Photos::clean_token((new Bpgpb_Google_Photos())->get_client_token());
        return $token ? $token['access_token'] : '';
    }

    /**
     * Exchange the admin-supplied refresh token for an access token and store it.
     */
    public function retrieve_refresh_token()
    {
        if (!current_user_can('manage_options')) {
            wp_send_json_error(__('Sorry, you are not allowed to do that.', 'embed-google-photos'));
        }
        if (!isset($_POST['nonce']) || !wp_verify_nonce(sanitize_text_field(wp_unslash($_POST['nonce'])), 'wp_rest')) {
            wp_send_json_error(__('This page is out of date. Please reload it and try again.', 'embed-google-photos'));
        }

        $existing     = get_option('bpgpb_auth_info');
        $is_connected = is_array($existing) && !empty($existing['client_secret']) && !empty($existing['refresh_token']);

        $should_i_save = isset($_POST['save']) ? sanitize_text_field(wp_unslash($_POST['save'])) : '';

        // On load (no save) return ONLY the connection status. The Client ID,
        // Client Secret and Refresh Token are secrets — they are stored and used
        // strictly server-side and are never sent back to the browser.
        if (!$should_i_save) {
            // Not connected either when Google has taken the access back. The saved credentials stay.
            // "saved" keeps Disconnect and "leave a field blank to keep it" available then.
            wp_send_json_success(['connected' => $is_connected && '' !== $this->get_access_token(), 'saved' => $is_connected]);
        }

        // Explicit disconnect: wipe every stored credential + token.
        $disconnect = isset($_POST['disconnect']) && sanitize_text_field(wp_unslash($_POST['disconnect']));
        if ($disconnect) {
            delete_option('bpgpb_auth_info');
            delete_option('bpgpb-google-photos');
            Bpgpb_Google_Photos::forget_state();
            wp_send_json_success(['connected' => false, 'saved' => false]);
        }

        $client_id     = isset($_POST['client_id']) ? sanitize_text_field(wp_unslash($_POST['client_id'])) : '';
        $client_secret = isset($_POST['client_secret']) ? sanitize_text_field(wp_unslash($_POST['client_secret'])) : '';
        $refresh_token = isset($_POST['refresh_token']) ? sanitize_text_field(wp_unslash($_POST['refresh_token'])) : '';

        // Write-only fields: because the browser never receives the saved secrets,
        // a blank field on save means "keep the value already stored".
        if ($is_connected) {
            // Cleaned again, like the new values above, before they are stored.
            $kept          = array_map('sanitize_text_field', array_filter($existing, 'is_string'));
            $client_id     = '' === $client_id ? ($kept['client_id'] ?? '') : $client_id;
            $client_secret = '' === $client_secret ? ($kept['client_secret'] ?? '') : $client_secret;
            $refresh_token = '' === $refresh_token ? ($kept['refresh_token'] ?? '') : $refresh_token;
        }

        if (!$client_id || !$client_secret || !$refresh_token) {
            wp_send_json_error(__('Please provide the Client ID, Client Secret and Refresh Token.', 'embed-google-photos'));
        }

        $data = compact('client_id', 'client_secret', 'refresh_token');

        $response = wp_safe_remote_post('https://oauth2.googleapis.com/token', [
            'user-agent' => self::user_agent(),
            'redirection' => 0,
            'body' => [
                'client_id'     => $client_id,
                'client_secret' => $client_secret,
                'refresh_token' => $refresh_token,
                'grant_type'    => 'refresh_token',
            ],
        ]);

        if (is_wp_error($response)) {
            self::fail_request('token', $response->get_error_message());
        }

        $answer = json_decode(wp_remote_retrieve_body($response), true);
        $token  = Bpgpb_Google_Photos::clean_token($answer);

        // Verify the credentials actually work before saving them, so the editor
        // can show a clear message instead of silently storing bad values.
        if (!$token) {
            if (defined('WP_DEBUG') && WP_DEBUG) {
                error_log('bpgpb token rejected: ' . wp_json_encode(isset($answer['error']) ? $answer['error'] : '')); // phpcs:ignore WordPress.PHP.DevelopmentFunctions.error_log_error_log
            }
            wp_send_json_error(__('Invalid credentials. Please re-check your Client ID, Client Secret and Refresh Token.', 'embed-google-photos'));
        }

        // autoload => false: secrets are only needed during admin actions, so keep
        // them out of the options loaded on every front-end request.
        update_option('bpgpb_auth_info', $data, false);
        update_option('bpgpb-google-photos', wp_json_encode([
            'access_token'  => $token['access_token'],
            'refresh_token' => $refresh_token,
        ]), false);
        Bpgpb_Google_Photos::mark_fresh($token['expires_in']);

        // Return ONLY the connection status — never echo the credentials back.
        wp_send_json_success(['connected' => true, 'saved' => true]);
    }

    /**
     * Report whether the site is connected to Google Photos (editor uses this).
     * Returns only a boolean — no access token or credential ever leaves the server.
     */
    public function bpgpb_retrieve_access_token()
    {
        $this->verify_admin_request();

        $access_token = $this->get_access_token();
        wp_send_json_success(['connected' => (bool) $access_token]);
    }

    /**
     * Create a Picker session. Returns the pickerUri the admin opens to select
     * photos, plus polling hints.
     */
    public function create_picker_session()
    {
        $this->verify_admin_request();

        $access_token = $this->get_access_token();
        if (!$access_token) {
            wp_send_json_error(__('Google Photos is not connected. Please connect your account in the Authorization sidebar.', 'embed-google-photos'));
        }

        $response = wp_safe_remote_post(self::PICKER_BASE . '/sessions', [
            'user-agent' => self::user_agent(),
            'redirection' => 0,
            'timeout' => 30,
            'headers' => [
                'Authorization' => 'Bearer ' . $access_token,
                'Content-Type'  => 'application/json',
            ],
            'body'    => '{}',
        ]);

        if (is_wp_error($response)) {
            self::fail_request('create_picker_session', $response->get_error_message());
        }

        $code = wp_remote_retrieve_response_code($response);
        $body = json_decode(wp_remote_retrieve_body($response), true);

        $picker_uri = self::clean_picker_uri(isset($body['pickerUri']) ? $body['pickerUri'] : '');
        $session_id = isset($body['id']) && self::is_session_id($body['id']) ? $body['id'] : '';

        if (200 !== (int) $code || !$picker_uri || !$session_id) {
            if (defined('WP_DEBUG') && WP_DEBUG) {
                error_log('bpgpb create_picker_session failed: ' . wp_json_encode(['status' => $code, 'error' => self::text(isset($body['error']) ? $body['error'] : [], 'status')])); // phpcs:ignore WordPress.PHP.DevelopmentFunctions.error_log_error_log
            }
            wp_send_json_error(__('Could not start a Google Photos picker session. Please reconnect your account and try again.', 'embed-google-photos'));
        }

        // pollingConfig.pollInterval looks like "5s"; (int) cast yields 5.
        $poll_seconds = isset($body['pollingConfig']['pollInterval']) ? (int) $body['pollingConfig']['pollInterval'] : 3;
        $poll_seconds = min(30, max(2, $poll_seconds));
        // How long Google keeps the session open for picking ("1800s"): 5 to 30 minutes.
        $wait_seconds = isset($body['pollingConfig']['timeoutIn']) ? (int) $body['pollingConfig']['timeoutIn'] : 0;
        $wait_seconds = min(30 * MINUTE_IN_SECONDS, max(5 * MINUTE_IN_SECONDS, $wait_seconds));

        wp_send_json_success([
            'sessionId'      => $session_id,
            'pickerUri'      => $picker_uri,
            'pollIntervalMs' => $poll_seconds * 1000,
            'timeoutMs'      => $wait_seconds * 1000,
        ]);
    }

    /** Poll a session; true once the user has finished picking. */
    public function poll_picker_session()
    {
        $this->verify_admin_request();

        $session_id = self::picker_session_id();

        $access_token = $this->get_access_token();
        $response = wp_safe_remote_get(self::PICKER_BASE . '/sessions/' . rawurlencode($session_id), [
            'user-agent' => self::user_agent(),
            'redirection' => 0,
            'timeout' => 30,
            'headers' => ['Authorization' => 'Bearer ' . $access_token],
        ]);

        if (is_wp_error($response)) {
            self::fail_request('poll_picker_session', $response->get_error_message());
        }
        if (200 !== (int) wp_remote_retrieve_response_code($response)) {
            self::fail_request('poll_picker_session', wp_remote_retrieve_response_code($response));
        }

        $body = json_decode(wp_remote_retrieve_body($response), true);
        wp_send_json_success(['mediaItemsSet' => !empty($body['mediaItemsSet'])]);
    }

    /**
     * Import the picked photos: list the session's media items, download each
     * (authenticated) into the Media Library, and return local attachment data.
     */
    public function import_picked_photos()
    {
        $this->verify_admin_request();

        $session_id = self::picker_session_id();

        $access_token = $this->get_access_token();
        if (!$access_token) {
            wp_send_json_error(__('Google Photos is not connected. Please connect your account in the Authorization sidebar.', 'embed-google-photos'));
        }

        // List every picked media item (paginated).
        $items      = [];
        $page_token = '';
        $pages      = 0;
        $is_all     = true; // Google listed every picked item.
        do {
            $url = add_query_arg(
                array_filter([
                    'sessionId' => $session_id,
                    'pageSize'  => 100,
                    'pageToken' => rawurlencode($page_token), // add_query_arg() does not encode values
                ]),
                self::PICKER_BASE . '/mediaItems'
            );

            $response = wp_safe_remote_get($url, [
                'user-agent' => self::user_agent(),
                'redirection' => 0,
                'timeout' => 30,
                'headers' => ['Authorization' => 'Bearer ' . $access_token],
            ]);
            if (is_wp_error($response) || 200 !== (int) wp_remote_retrieve_response_code($response)) {
                if (!$items) {
                    self::fail_import(is_wp_error($response) ? $response->get_error_message() : wp_remote_retrieve_response_code($response));
                }
                $is_all = false;
                break;
            }

            $body = json_decode(wp_remote_retrieve_body($response), true);
            if (!empty($body['mediaItems']) && is_array($body['mediaItems'])) {
                $items = array_merge($items, $body['mediaItems']);
            }
            $last_token = $page_token;
            $page_token = self::text($body, 'nextPageToken');
            $pages++;
            // Safety ceilings so a runaway session can't loop forever, even when Google keeps
            // sending empty pages; well above any realistic single-gallery pick.
        } while ($page_token && $page_token !== $last_token && $pages < self::MAX_PICKER_PAGES && count($items) < 2000);

        // A next page that was not read: the ceiling was reached.
        $is_all = $is_all && !$page_token;

        // Download + sideload each picked item into the Media Library.
        $photos = [];
        foreach ($items as $item) {
            $type       = self::text($item, 'type');
            $media_file = is_array($item) && isset($item['mediaFile']) ? $item['mediaFile'] : [];
            $base_url   = self::text($media_file, 'baseUrl');
            if (!$base_url) {
                continue;
            }
            $filename  = self::text($media_file, 'filename');
            $mime_type = self::text($media_file, 'mimeType');

            // Caption data: title (from filename) + original creation date.
            // The Picker API exposes the creation time on the media item itself
            // (createTime), not inside mediaFileMetadata.
            $created = self::clean_date(self::text($item, 'createTime'));
            $title   = sanitize_text_field(pathinfo($filename, PATHINFO_FILENAME));

            if ('VIDEO' === $type) {
                // Picker API: append "=dv" to download the actual video bytes,
                // and "=w2048" to grab a still frame we can use as a poster.
                $video_ext = $this->ext_from_mime($mime_type, 'mp4');
                $video_id  = $this->sideload_media($base_url . '=dv', $this->safe_name($filename, $base_url, $video_ext), $access_token, 120);
                if (!$video_id) {
                    continue;
                }

                $poster_id  = $this->sideload_media($base_url . '=w2048', $this->safe_name($filename, $base_url, 'jpg'), $access_token);
                $video_url  = wp_get_attachment_url($video_id);
                $poster_url = $poster_id ? wp_get_attachment_image_url($poster_id, 'large') : '';
                $poster_sm  = $poster_id ? wp_get_attachment_image_url($poster_id, 'thumbnail') : '';

                $photos[] = [
                    'id'          => $video_id,
                    'type'        => 'video',
                    'url'         => $video_url ? $video_url : '',
                    'thumb'       => $poster_url ? $poster_url : '',
                    'placeholder' => $poster_sm ? $poster_sm : ($poster_url ? $poster_url : ''),
                    'title'       => $title,
                    'date'        => $created,
                    'width'       => 0,
                    'height'      => 0,
                ];
                continue;
            }

            if ('PHOTO' !== $type) {
                continue;
            }

            $attachment_id = $this->sideload_media($base_url . '=w2048', $this->safe_name($filename, $base_url, 'jpg'), $access_token);
            if (!$attachment_id) {
                continue;
            }

            $full   = wp_get_attachment_image_url($attachment_id, 'full');
            $large  = wp_get_attachment_image_url($attachment_id, 'large');
            $small  = wp_get_attachment_image_url($attachment_id, 'thumbnail');
            $srcset = wp_get_attachment_image_srcset($attachment_id, 'full');
            $meta   = wp_get_attachment_metadata($attachment_id);
            // Seed the alt text from any alt already set on the Media Library
            // attachment, so images that were described once carry it over.
            $alt    = get_post_meta($attachment_id, '_wp_attachment_image_alt', true);

            $photos[] = [
                'id'          => $attachment_id,
                'type'        => 'image',
                'url'         => $full ? $full : '',
                'thumb'       => $large ? $large : ($full ? $full : ''),
                // Tiny image used as the blurred "blur-up" placeholder.
                'placeholder' => $small ? $small : '',
                // Responsive candidates so the browser picks the right size.
                'srcset'      => $srcset ? $srcset : '',
                // Alt text (editable per image in the block; SEO + accessibility).
                'alt'         => $alt ? $alt : '',
                'title'       => $title,
                'date'        => $created,
                'width'       => isset($meta['width']) ? (int) $meta['width'] : 0,
                'height'      => isset($meta['height']) ? (int) $meta['height'] : 0,
            ];
        }

        // Best-effort session cleanup.
        wp_safe_remote_request(self::PICKER_BASE . '/sessions/' . rawurlencode($session_id), [
            'user-agent' => self::user_agent(),
            'redirection' => 0,
            'method'  => 'DELETE',
            'timeout' => 15,
            'headers' => ['Authorization' => 'Bearer ' . $access_token],
        ]);

        if ($items && !$photos) {
            self::fail_import('no picked item could be saved');
        }

        // The editor says when something is missing.
        wp_send_json_success(['photos' => $photos, 'failed' => count($items) - count($photos), 'complete' => $is_all]);
    }

    /**
     * Download an authenticated media file (photo or video) from the Picker API
     * and add it to the Media Library. Returns an attachment ID, or 0 on failure.
     *
     * @param string $download_url Full baseUrl including the download param (=w2048 / =dv).
     * @param string $safe_name    Target filename with the correct extension.
     * @param string $access_token OAuth bearer token.
     * @param int    $timeout      Request timeout in seconds (videos need more).
     */
    private function sideload_media($download_url, $safe_name, $access_token, $timeout = 30)
    {
        // Runs only in admin-ajax.php, which has already loaded media_handle_sideload() and the file helpers.
        if (!function_exists('media_handle_sideload')) {
            return 0;
        }

        if (!self::is_media_host($download_url)) {
            return 0;
        }

        $tmp = wp_tempnam($safe_name);
        if (!$tmp) {
            return 0;
        }

        if (!self::download($download_url, $access_token, $timeout, $tmp)) {
            wp_delete_file($tmp);
            return 0;
        }

        $file_array    = ['name' => $safe_name, 'tmp_name' => $tmp];
        $attachment_id = media_handle_sideload($file_array, 0);

        if (is_wp_error($attachment_id)) {
            wp_delete_file($tmp);
            return 0;
        }
        return (int) $attachment_id;
    }

    /** Whether the address is on Google's own media host, over HTTPS: the only place the access token is sent for a download. */
    private static function is_media_host($url)
    {
        // No line breaks, spaces, backslash or "user@" in an address that gets the token.
        if (preg_match('/[\x00-\x20\x7f\\\\@]/', $url)) {
            return false;
        }
        $host = strtolower((string) wp_parse_url($url, PHP_URL_HOST));
        // Not bc.googleusercontent.com: those names belong to the servers of Google Cloud customers.
        return 'https' === wp_parse_url($url, PHP_URL_SCHEME) && 1 === preg_match('/(^|\.)googleusercontent\.com$/D', $host) && !preg_match('/(^|\.)bc\.googleusercontent\.com$/D', $host);
    }

    /**
     * Saves a media address to the temporary file $tmp, straight from the network so a long video does not fill the
     * memory; false on failure. Redirects are followed here, one by one, because WordPress would send the
     * Authorization header along to whatever host a redirect names.
     */
    private static function download($url, $access_token, $timeout, $tmp)
    {
        for ($hop = 0; $hop <= self::MAX_REDIRECTS; $hop++) {
            if ('https' !== wp_parse_url($url, PHP_URL_SCHEME)) {
                return false;
            }

            $response = wp_safe_remote_get($url, [
                'user-agent'  => self::user_agent(),
                'timeout'     => $timeout,
                'stream'      => true,
                'filename'    => $tmp,
                'redirection' => 0,
                'headers'     => self::is_media_host($url) ? ['Authorization' => 'Bearer ' . $access_token] : [],
            ]);
            if (is_wp_error($response)) {
                return false;
            }

            $code = (int) wp_remote_retrieve_response_code($response);
            if (200 === $code) {
                clearstatcache(true, $tmp);
                return filesize($tmp) > 0;
            }

            $location = wp_remote_retrieve_header($response, 'location');
            if (!in_array($code, [301, 302, 303, 307, 308], true) || !is_string($location) || '' === $location) {
                return false;
            }
            $url = WP_Http::make_absolute_url($location, $url);
        }

        return false;
    }

    /**
     * Build a safe filename with the given extension, falling back to a unique
     * name derived from the download URL when Google gives us no filename.
     */
    private function safe_name($filename, $base_url, $ext)
    {
        $base = pathinfo(sanitize_file_name($filename), PATHINFO_FILENAME);
        if ('' === $base) {
            $base = 'google-media-' . substr(md5($base_url), 0, 8);
        }
        return $base . '.' . $ext;
    }

    /** Map a Google video MIME type to a file extension. */
    private function ext_from_mime($mime, $default = 'mp4')
    {
        $map = [
            'video/mp4'       => 'mp4',
            'video/quicktime' => 'mov',
            'video/webm'      => 'webm',
            'video/x-m4v'     => 'm4v',
            'video/3gpp'      => '3gp',
        ];
        return isset($map[$mime]) ? $map[$mime] : $default;
    }
}

new Bpgpb_Google_Photos_API();
