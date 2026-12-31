<?php
// ABS PATH
if (!defined('ABSPATH')) {exit;}

class Bpgpb_Google_Photos {

    // While the current access token is still valid.
    const FRESH_TRANSIENT = 'bpgpb_expireTime';

    // After a failed renewal: no new request to Google until it runs out.
    const FAILED_TRANSIENT = 'bpgpb_refresh_failed';

    /**
     * The parts of Google's token answer this plugin uses, or null when it holds no valid access token.
     *
     * @return array{access_token:string,expires_in:int}|null
     */
    public static function clean_token($response)
    {
        $access_token = is_array($response) && isset($response['access_token']) && is_string($response['access_token']) ? $response['access_token'] : '';

        // The characters a Bearer token may have (RFC 6750).
        if (!preg_match('/^[A-Za-z0-9._~+\/-]{1,4096}=*$/D', $access_token)) {
            return null;
        }

        $expires_in = isset($response['expires_in']) && is_scalar($response['expires_in']) ? absint($response['expires_in']) : 0;

        return ['access_token' => sanitize_text_field($access_token), 'expires_in' => $expires_in ? $expires_in : HOUR_IN_SECONDS];
    }

    /** Remember a working token: renewed shortly before Google ends it, after about an hour. */
    public static function mark_fresh($expires_in)
    {
        $seconds = min(HOUR_IN_SECONDS, max(2 * MINUTE_IN_SECONDS, $expires_in)) - 100;
        set_transient(self::FRESH_TRANSIENT, $seconds, $seconds);
        delete_transient(self::FAILED_TRANSIENT);
    }

    public static function forget_state()
    {
        delete_transient(self::FRESH_TRANSIENT);
        delete_transient(self::FAILED_TRANSIENT);
    }

    /**
     * The saved access and refresh token. Versions up to 1.5.0 saved Google's whole answer without checking it: such an
     * option is written again at once with only these two values, cleaned.
     */
    private static function stored_token()
    {
        $saved = get_option('bpgpb-google-photos');
        if (!is_string($saved) || '' === $saved) {
            return null;
        }

        $token  = json_decode($saved, true);
        $access = self::clean_token($token);
        $clean  = ['access_token' => $access ? $access['access_token'] : '', 'refresh_token' => ''];
        if (isset($token['refresh_token']) && is_string($token['refresh_token'])) {
            $clean['refresh_token'] = sanitize_text_field($token['refresh_token']);
        }
        if ('' === $clean['refresh_token'] && '[]' !== $saved) {
            // The administrator's own credentials are kept apart, so a damaged answer never ends the connection.
            $info = get_option('bpgpb_auth_info');
            $clean['refresh_token'] = is_array($info) && isset($info['refresh_token']) && is_string($info['refresh_token']) ? sanitize_text_field($info['refresh_token']) : '';
        }

        if ('' === implode('', $clean)) {
            // Disconnected ("[]"), or nothing usable.
            if ('[]' !== $saved) {
                update_option('bpgpb-google-photos', '[]', false);
            }
            return null;
        }

        if ($clean !== $token) {
            update_option('bpgpb-google-photos', wp_json_encode($clean), false);
            if (!$access) {
                // No usable access token: ask Google for a new one now, not when the old one would have ended.
                self::forget_state();
            }
        }

        return $clean;
    }

    /** Cleans what earlier versions left, without waiting for the next gallery to be edited. Writes only when something is unclean. */
    public static function clean_stored_token()
    {
        // Versions 1.0.1 to 1.0.7 saved an access token here as it came. Nothing reads it any more.
        if (false !== get_option('bbb_access_token')) {
            delete_option('bbb_access_token');
        }
        self::stored_token();
    }

    public function get_client_token()
    {
        $token = self::stored_token();
        $failed = get_transient(self::FAILED_TRANSIENT);
        if ('revoked' === $failed && !get_transient(self::FRESH_TRANSIENT)) {
            return null;
        }
        $is_not_expired = get_transient(self::FRESH_TRANSIENT) || $failed;
        if (!$is_not_expired && isset($token['refresh_token']) && $token['refresh_token'] != '') {
            $info = get_option('bpgpb_auth_info');
            if (!is_array($info) || empty($info['client_id']) || empty($info['client_secret']) || empty($info['refresh_token'])) {
                return $token;
            }

            $response = wp_safe_remote_post('https://oauth2.googleapis.com/token', [
                'method' => 'POST',
                'redirection' => 0,
                'user-agent' => Bpgpb_Google_Photos_API::user_agent(),
                'body' => array(
                    "client_id" => $info['client_id'],
                    "client_secret" => $info['client_secret'],
                    "refresh_token" =>  $info['refresh_token'],
                    "grant_type" => "refresh_token"
                ),
            ]);

            $answer    = json_decode(wp_remote_retrieve_body($response), true);
            $new_token = self::clean_token($answer);

            if (!$new_token) {
                // A revoked token or no answer: every opened gallery block would ask again, so wait first.
                // With these answers the saved credentials no longer work: then the site is not connected.
                $is_revoked = is_array($answer) && isset($answer['error']) && in_array($answer['error'], ['invalid_grant', 'invalid_client', 'deleted_client', 'unauthorized_client'], true);
                set_transient(self::FAILED_TRANSIENT, $is_revoked ? 'revoked' : 1, 5 * MINUTE_IN_SECONDS);
                return $is_revoked ? null : $token;
            }

            $token = [
                'access_token'  => $new_token['access_token'],
                'refresh_token' => sanitize_text_field($info['refresh_token']),
            ];
            update_option('bpgpb-google-photos', wp_json_encode($token), false);
            self::mark_fresh($new_token['expires_in']);
        }
        return $token;
    }
}

add_action('admin_init', ['Bpgpb_Google_Photos', 'clean_stored_token']);
