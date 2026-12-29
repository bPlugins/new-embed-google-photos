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

    public function get_client_token()
    {
        $token = json_decode(get_option('bpgpb-google-photos') ?: '', true);
        $is_not_expired = get_transient(self::FRESH_TRANSIENT) || get_transient(self::FAILED_TRANSIENT);
        if (!$is_not_expired && isset($token['refresh_token']) && $token['refresh_token'] != '') {
            $info = get_option('bpgpb_auth_info');
            if (!is_array($info) || empty($info['client_id']) || empty($info['client_secret']) || empty($info['refresh_token'])) {
                return $token;
            }

            $response = wp_safe_remote_post('https://oauth2.googleapis.com/token', [
                'method' => 'POST',
                'user-agent' => Bpgpb_Google_Photos_API::user_agent(),
                'body' => array(
                    "client_id" => $info['client_id'],
                    "client_secret" => $info['client_secret'],
                    "refresh_token" =>  $info['refresh_token'],
                    "grant_type" => "refresh_token"
                ),
            ]);

            $new_token = self::clean_token(json_decode(wp_remote_retrieve_body($response), true));

            if (!$new_token) {
                // A revoked token or no answer: every opened gallery block would ask again, so wait first.
                set_transient(self::FAILED_TRANSIENT, 1, 5 * MINUTE_IN_SECONDS);
                return $token;
            }

            // Only the keys in use; earlier versions stored Google's whole answer.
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
