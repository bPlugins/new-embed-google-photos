<?php
// ABS PATH
if (!defined('ABSPATH')) {
    exit;
}

/**
 * Shared album link (free).
 *
 * Adds the photos of a PUBLIC shared Google Photos album to a gallery when the
 * editor clicks "Save & Sync". Needs no Google Client ID/Secret: we read the
 * album's share page, the same way a browser does. Album photos load straight
 * from Google; nothing is downloaded to the site.
 */
class Bpgpb_Album_Link
{
    // Ids for Google-hosted photos start here (1e9..2e9, inside 32-bit range).
    const REMOTE_ID_BASE = 1000000000;

    // 300 photos per page, so this allows albums of up to 15,000 photos.
    const MAX_ALBUM_PAGES = 50;

    public function __construct()
    {
        add_action('wp_ajax_bpgpb_sync_album', [$this, 'ajax_sync_album']);
    }

    /**
     * Editor "Save & Sync": read the shared album and return the photos that
     * aren't in the gallery yet, so the block can add them to selectedPhotos.
     */
    public function ajax_sync_album()
    {
        if (!current_user_can('manage_options')) {
            wp_send_json_error(__('Sorry, you are not allowed to do that.', 'embed-google-photos'));
        }
        if (!isset($_POST['nonce']) || !wp_verify_nonce(sanitize_text_field(wp_unslash($_POST['nonce'])), 'wp_rest')) {
            wp_send_json_error(__('This page is out of date. Please reload it and try again.', 'embed-google-photos'));
        }

        $url = isset($_POST['url']) && is_string($_POST['url']) ? esc_url_raw(wp_unslash($_POST['url'])) : '';
        $url = preg_replace('#^http://#i', 'https://', $url);
        if (!$this->is_valid_album_url($url)) {
            wp_send_json_error(__('Please enter a valid Google Photos shared album link.', 'embed-google-photos'));
        }

        // syncKeys already in the gallery, so we skip photos already added.
        $existing = [];
        if (isset($_POST['existing']) && is_string($_POST['existing'])) {
            $decoded = json_decode(sanitize_text_field(wp_unslash($_POST['existing'])), true);
            if (is_array($decoded)) {
                $existing = array_map('strval', array_filter($decoded, 'is_scalar'));
            }
        }

        $photos = $this->sync_album($url, $existing);
        if (is_wp_error($photos)) {
            wp_send_json_error($photos->get_error_message());
        }

        // "complete" is false when Google sent only a part of the album: the editor then removes no photo.
        wp_send_json_success(['photos' => $photos, 'added' => count($photos), 'more' => false, 'complete' => $this->is_complete]);
    }

    // Whether the last scrape_album() read the album to its end.
    private $is_complete = false;

    private function sync_album($url, array $existing_keys)
    {
        $items = $this->scrape_album($url);
        if (is_wp_error($items)) {
            return $items;
        }
        if (empty($items)) {
            return new WP_Error('empty', __('No photos were found at that link. Make sure the album is shared via link.', 'embed-google-photos'));
        }

        $existing = array_flip($existing_keys);
        $photos   = [];

        foreach ($items as $item) {
            $sync_key = md5($item['url']);
            if (isset($existing[$sync_key])) {
                continue; // already in the gallery
            }
            $photos[] = $this->remote_photo($item, $sync_key);
        }

        return $photos;
    }

    /**
     * Build a photo that loads from Google instead of the Media Library.
     *
     * Google resizes on the fly via the "=w<width>" suffix, so the grid, srcset
     * and lightbox all come from the same base URL. The id is a stable number
     * derived from the syncKey, far above real attachment ids; the "remote" flag
     * tells every attachment lookup to skip it.
     */
    private function remote_photo(array $item, $sync_key)
    {
        $base   = esc_url_raw($item['url'], ['https']);
        $srcset = [];
        foreach ([400, 800, 1200, 1600, 2048] as $w) {
            $srcset[] = $base . '=w' . $w . ' ' . $w . 'w';
        }

        return [
            'id'          => self::REMOTE_ID_BASE + (crc32($sync_key) % self::REMOTE_ID_BASE),
            'remote'      => true,
            'type'        => 'image',
            'url'         => $base . '=w2048',
            'thumb'       => $base . '=w1024',
            'placeholder' => $base . '=w64',
            'srcset'      => implode(', ', $srcset),
            'alt'         => '',
            'title'       => '',
            'date'        => '',
            'width'       => isset($item['width']) ? (int) $item['width'] : 0,
            'height'      => isset($item['height']) ? (int) $item['height'] : 0,
            'syncKey'     => $sync_key,
            'album'       => '',
        ];
    }

    /**
     * Fetch a shared album and return every photo's base URL (+ size).
     *
     * The share page embeds the first 300 photos in its "ds:1" data block, along
     * with a page token; the rest come from Google's own "snAcKc" paging call,
     * 300 at a time. If the data block can't be read we fall back to scanning
     * the HTML for "/pw/" URLs (first batch only).
     *
     * @return array<int,array{url:string,width?:int,height?:int}>|WP_Error
     */
    private function scrape_album($url)
    {
        $this->is_complete = false;

        // wp_safe_remote_get validates the URL (and every redirect hop), rejecting
        // private/reserved IPs, so the link can't be used to reach internal hosts.
        $response = wp_safe_remote_get($url, [
            'timeout'     => 30,
            'redirection' => 5,
            'user-agent'  => Bpgpb_Google_Photos_API::user_agent(),
            'headers'     => ['Accept-Language' => 'en-US,en;q=0.9'],
        ]);

        // The HTTP error's own text stays on the server; the editor gets the plain message below.
        if (is_wp_error($response) || 200 !== (int) wp_remote_retrieve_response_code($response)) {
            return new WP_Error('http', __('Could not open the album link.', 'embed-google-photos'));
        }

        $body = wp_remote_retrieve_body($response);
        if ('' === $body) {
            return [];
        }

        $data = $this->page_data($body);
        if (null === $data) {
            return $this->scan_album_html($body);
        }

        $items = $this->payload_items(isset($data[1]) ? $data[1] : []);
        $token = (isset($data[2]) && is_string($data[2])) ? $data[2] : '';

        // og:url carries the album id and share key the paging call needs.
        if ($token && preg_match('#property="og:url" content="https://photos\.google\.com/share/([A-Za-z0-9_-]+)\?key=([A-Za-z0-9_-]+)"#', $body, $m)) {
            $pages = 1;
            while ($token && $pages < self::MAX_ALBUM_PAGES) {
                $next = $this->fetch_album_page($m[1], $m[2], $token);
                if (null === $next) {
                    break; // keep what we have rather than failing the sync
                }
                $items = array_merge($items, $next['items']);
                $token = $next['token'];
                $pages++;
            }
        }

        // A page token that is left means that more photos follow.
        $this->is_complete = '' === $token;

        // A photo can repeat across pages; keep the first.
        $seen = [];
        $out  = [];
        foreach ($items as $item) {
            if (!isset($seen[$item['url']])) {
                $seen[$item['url']] = true;
                $out[] = $item;
            }
        }
        return $out;
    }

    /** Decode the share page's "ds:1" data block. Null when it can't be read. */
    private function page_data($body)
    {
        $key = strpos($body, "key: 'ds:1'");
        if (false === $key) {
            return null;
        }
        $start = strpos($body, 'data:', $key);
        $end   = false === $start ? false : strpos($body, ', sideChannel', $start);
        if (false === $start || false === $end) {
            return null;
        }
        $data = json_decode(substr($body, $start + 5, $end - $start - 5), true);
        return (is_array($data) && isset($data[1]) && is_array($data[1])) ? $data : null;
    }

    /** Map payload photo rows ["<id>",["<url>",<w>,<h>,…],…] to items. */
    private function payload_items($rows)
    {
        $items = [];
        foreach ((array) $rows as $row) {
            $media = (is_array($row) && isset($row[1]) && is_array($row[1])) ? $row[1] : [];
            $img   = isset($media[0]) && is_string($media[0]) ? $media[0] : '';
            // The D flag: without it, "$" also accepts an address that ends in a line break.
            if (!preg_match('#^https://lh3\.googleusercontent\.com/pw/[A-Za-z0-9_-]{1,2048}$#D', $img)) {
                continue;
            }
            $items[] = [
                'url'    => $img,
                'width'  => self::pixels($media[1] ?? 0),
                'height' => self::pixels($media[2] ?? 0),
            ];
        }
        return $items;
    }

    /** A width or height from Google's answer; 0 (unknown) when it is not a sensible number. */
    private static function pixels($value)
    {
        return is_numeric($value) && $value >= 1 && $value <= 100000 ? (int) $value : 0;
    }

    /**
     * Next page of a shared album via Google's "snAcKc" call (the one the share
     * page itself uses to load more). Returns null on any failure.
     *
     * @return array{items:array,token:string}|null
     */
    private function fetch_album_page($album_id, $auth_key, $token)
    {
        $request  = wp_json_encode([[['snAcKc', wp_json_encode([$album_id, $token, null, $auth_key]), null, 'generic']]]);
        $response = wp_safe_remote_post('https://photos.google.com/_/PhotosUi/data/batchexecute?rpcids=snAcKc&rt=c', [
            'timeout'    => 30,
            'user-agent' => Bpgpb_Google_Photos_API::user_agent(),
            'body'       => ['f.req' => $request],
        ]);
        if (is_wp_error($response) || 200 !== (int) wp_remote_retrieve_response_code($response)) {
            return null;
        }

        // The reply is length-prefixed JSON lines; the page is a JSON string at
        // [0][2] of the ["wrb.fr","snAcKc",…] line. Parsed with json_decode, not a
        // regex: a regex over the ~140 KB line hits PCRE's backtrack limit.
        $data = null;
        foreach (explode("\n", wp_remote_retrieve_body($response)) as $line) {
            if (0 !== strpos($line, '[["wrb.fr","snAcKc"')) {
                continue;
            }
            $envelope = json_decode($line, true);
            if (isset($envelope[0][2]) && is_string($envelope[0][2])) {
                $data = json_decode($envelope[0][2], true);
            }
            break;
        }
        if (!is_array($data)) {
            return null;
        }

        return [
            'items' => $this->payload_items(isset($data[1]) ? $data[1] : []),
            'token' => (isset($data[2]) && is_string($data[2])) ? $data[2] : '',
        ];
    }

    /**
     * Fallback: scan the HTML for "/pw/<id>" photo URLs (first batch only).
     * The og:image cover is skipped since it repeats one of the album photos.
     */
    private function scan_album_html($body)
    {
        if (!preg_match_all('#https://lh3\.googleusercontent\.com/pw/[A-Za-z0-9_-]{1,2048}(?![A-Za-z0-9_-])#', $body, $matches)) {
            return [];
        }

        $cover = preg_match('#property="og:image" content="(https://lh3\.googleusercontent\.com/pw/[A-Za-z0-9_-]{1,2048}(?![A-Za-z0-9_-]))#', $body, $cm) ? $cm[1] : '';

        $dims = [];
        if (preg_match_all('#"(https://lh3\.googleusercontent\.com/pw/[A-Za-z0-9_-]{1,2048})",(\d+),(\d+)#', $body, $dim_matches, PREG_SET_ORDER)) {
            foreach ($dim_matches as $dm) {
                $dims[$dm[1]] = [self::pixels($dm[2]), self::pixels($dm[3])];
            }
        }

        $seen  = [];
        $items = [];
        foreach ($matches[0] as $img_url) {
            if (isset($seen[$img_url]) || $img_url === $cover) {
                continue;
            }
            $seen[$img_url] = true;
            $item = ['url' => $img_url];
            if (isset($dims[$img_url])) {
                list($item['width'], $item['height']) = $dims[$img_url];
            }
            $items[] = $item;
        }
        return $items;
    }

    /** Whether the URL looks like a Google Photos shared-album link. */
    private function is_valid_album_url($url)
    {
        if (!$url || !wp_http_validate_url($url) || 'https' !== wp_parse_url($url, PHP_URL_SCHEME) || wp_parse_url($url, PHP_URL_PORT)) {
            return false;
        }
        $host = strtolower((string) wp_parse_url($url, PHP_URL_HOST));
        // Only Google Photos' own share hosts. The generic goo.gl shortener is
        // deliberately excluded — it can redirect anywhere.
        return in_array($host, ['photos.app.goo.gl', 'photos.google.com'], true);
    }
}

new Bpgpb_Album_Link();
