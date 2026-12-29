<?php
// ABS PATH
if (!defined('ABSPATH')) {
    exit;
}

/**
 * Template Library: the editor modal's AJAX endpoints, proxied to
 * templates.bplugins.com. Nothing is sent to that server until an administrator
 * clicks Connect in the library. Demo photos stay on Google, so import returns
 * the markup unchanged.
 */
class Bpgpb_Templates
{
    const PLUGIN_SLUG = 'embed-google-photos';

    const API = 'https://templates.bplugins.com/wp-json/gutenberg-templates/v1';

    const TIMEOUT = 8;

    const NONCE = 'bpgpb_template';

    // The plugin's settings array; the library's connection is its `template_consent` key.
    const OPTIONS_KEY = 'bpgpb_options';

    // Each user's favorites live in their own user meta; earlier versions kept one shared list in an option.
    const FAVORITES_META = 'bpgpb_favorite_templates';

    const FAVORITES_OPTION = 'bpgpbFavoritesTemplates';

    public function __construct()
    {
        add_action('wp_ajax_bpgpb_template_consent', [$this, 'template_consent']);
        add_action('wp_ajax_bpgpb_templates_main', [$this, 'templates_main']);
        add_action('wp_ajax_bpgpb_templates', [$this, 'templates']);
        add_action('wp_ajax_bpgpb_template_import', [$this, 'template_import']);
        add_action('wp_ajax_bpgpb_template_counts', [$this, 'template_counts']);
        add_action('wp_ajax_bpgpb_template_favorites', [$this, 'template_favorites']);
    }

    private static function guard($verified)
    {
        if (!$verified) {
            wp_send_json_error('Invalid Request');
        }

        if (!current_user_can('edit_posts')) {
            wp_send_json_error('Insufficient Permissions');
        }
    }

    // Connected by an administrator from the library's Connect screen; a missing key means not connected.
    public static function has_consent()
    {
        return !empty(((array) get_option(self::OPTIONS_KEY, []))['template_consent']);
    }

    // Connect (allow=1) or disconnect (allow=0). Administrators only.
    public function template_consent()
    {
        check_ajax_referer(self::NONCE, '_wpnonce');

        if (!current_user_can('manage_options')) {
            wp_send_json_error(__('Only an administrator can connect the Template Library.', 'embed-google-photos'));
        }

        $options = (array) get_option(self::OPTIONS_KEY, []);
        $options['template_consent'] = '1' === sanitize_text_field(wp_unslash($_POST['allow'] ?? ''));
        update_option(self::OPTIONS_KEY, $options);

        wp_send_json_success(['granted' => self::has_consent()]);
    }

    // Nothing reaches the template server until the library is connected.
    private static function require_consent()
    {
        if (!self::has_consent()) {
            wp_send_json_error(__('The Template Library is not connected.', 'embed-google-photos'));
        }
    }

    private static function type($type)
    {
        return 'pages' === $type ? 'pages' : 'patterns';
    }

    // The one message editors see when the template server fails.
    private static function unreachable()
    {
        return __('Something went wrong in the Template Library. Please try again.', 'embed-google-photos');
    }

    // Every request to the template server. WordPress's default User-Agent would send the site's address.
    private static function get_json($url)
    {
        $response = wp_safe_remote_get($url, [
            'timeout'    => self::TIMEOUT,
            'user-agent' => 'GalleryForGooglePhotos/' . BPGPB_PLUGIN_VERSION,
        ]);

        if (is_wp_error($response)) {
            return $response;
        }

        return json_decode(wp_remote_retrieve_body($response));
    }

    // Every template of this plugin, with only the requested fields.
    private static function all_templates($type, $fields)
    {
        return self::get_json(add_query_arg([
            'type'   => $type,
            'plugin' => self::PLUGIN_SLUG,
            'fields' => $fields,
            'limit'  => 10000,
            'start'  => 0,
            'end'    => 10000,
        ], self::API . '/blocks'));
    }

    // Templates made with the separate Pro plugin; they are never listed, counted or imported here.
    private static function is_pro_template($item)
    {
        return isset($item->category) && is_array($item->category) && in_array('pro', $item->category, true);
    }

    // A template's categories without the server's free / pro tier label.
    private static function content_categories($item)
    {
        $cats = isset($item->category) && is_array($item->category) ? $item->category : [];

        return array_values(array_diff($cats, ['free', 'pro']));
    }

    // Category list, limited to the categories this plugin's templates use.
    public function templates_main()
    {
        self::guard(check_ajax_referer(self::NONCE, '_wpnonce', false));
        self::require_consent();

        $type = self::type(sanitize_text_field(wp_unslash($_POST['type'] ?? 'patterns')));
        $typeFilter = 'patterns' === $type ? 'patterns-category' : 'pages-category';

        $body = self::get_json(self::API . "/taxonomy/taxonomies/plugin,type,{$typeFilter}");

        if (is_wp_error($body)) {
            wp_send_json_error(self::unreachable());
        }

        if ($body && isset($body->{$typeFilter})) {
            $mine = $this->plugin_categories($type);

            $body->{$typeFilter} = array_values(array_filter($body->{$typeFilter}, function ($cat) use ($mine) {
                return isset($cat->name) && in_array($cat->name, $mine, true);
            }));
        }

        wp_send_json_success($body);
    }

    private function plugin_categories($type)
    {
        $body = self::all_templates($type, 'category');

        if (is_wp_error($body) || !$body || !isset($body->patterns)) {
            return [];
        }

        $categories = [];

        foreach ($body->patterns as $pattern) {
            if (!self::is_pro_template($pattern)) {
                $categories = array_merge($categories, self::content_categories($pattern));
            }
        }

        return array_unique($categories);
    }

    public function templates()
    {
        self::guard(check_ajax_referer(self::NONCE, '_wpnonce', false));
        self::require_consent();

        $type = self::type(sanitize_text_field(wp_unslash($_POST['type'] ?? 'patterns')));
        $category = sanitize_text_field(wp_unslash($_POST['category'] ?? 'all'));
        $pageNumber = max(1, absint(wp_unslash($_POST['pageNumber'] ?? 1)));
        $perPage = min(100, max(1, absint(wp_unslash($_POST['perPage'] ?? 9))));
        $search = sanitize_text_field(wp_unslash($_POST['search'] ?? ''));
        // Fetch every match and page it here, so Pro-plugin templates can be left out before paging.
        $body = self::get_json(add_query_arg([
            'type'     => $type,
            'start'    => 0,
            'end'      => 10000,
            'limit'    => 10000,
            'plugin'   => self::PLUGIN_SLUG,
            'category' => rawurlencode($category),
            'keywords' => rawurlencode($search),
            'fields'   => 'ID,category,keywords,original_content,thumbnail,title,type,url,preview_url',
        ], self::API . '/blocks'));

        if (is_wp_error($body)) {
            wp_send_json_error(self::unreachable());
        }

        wp_send_json_success(self::free_only($body, $pageNumber, $perPage));
    }

    /**
     * Only the templates that work in this plugin; the Pro plugin's are left out before paging.
     * Titles arrive HTML-encoded ("&amp;"); the modal prints them as text.
     */
    private static function free_only($body, $pageNumber, $perPage)
    {
        if (!$body || !isset($body->patterns) || !is_array($body->patterns)) {
            return $body;
        }

        $free = [];
        foreach ($body->patterns as $item) {
            if (self::is_pro_template($item)) {
                continue;
            }

            if (isset($item->title)) {
                $item->title = html_entity_decode($item->title, ENT_QUOTES, 'UTF-8');
            }

            $item->category = self::content_categories($item);

            $free[] = $item;
        }

        $body->count = count($free);
        $body->patterns = array_slice($free, ($pageNumber - 1) * $perPage, $perPage);

        foreach ($body->patterns as $item) {
            if (isset($item->original_content)) {
                $item->original_content = self::clean_markup($item->original_content);
            }
        }

        return $body;
    }

    /**
     * Template markup comes from another server, and the editor previews and inserts it. A template is made of
     * gallery blocks, which save no HTML of their own, so only their block comments are kept, with every text in
     * their settings cleaned. A comment with nothing to clean is passed on exactly as it came.
     */
    private static function clean_markup($content)
    {
        // The attribute part is WP_Block_Parser's own pattern.
        if (!is_string($content) || !preg_match_all('/<!--\s+wp:bpgpb\/google-photos\s+(?:({(?:(?:[^}]+|}+(?=})|(?!}\s+\/?-->).)*+)?})\s+)?\/-->/s', $content, $blocks, PREG_SET_ORDER)) {
            return '';
        }

        $clean = [];
        foreach ($blocks as $block) {
            if (empty($block[1])) {
                $clean[] = $block[0];
                continue;
            }

            // Objects, not arrays, so an empty {} stays {}.
            $attributes = json_decode($block[1]);
            if (!is_object($attributes)) {
                continue;
            }

            $changed    = false;
            $attributes = self::clean_values($attributes, $changed);
            $clean[]    = $changed ? '<!-- wp:bpgpb/google-photos ' . serialize_block_attributes($attributes) . ' /-->' : $block[0];
        }

        return implode("\n\n", $clean);
    }

    // The settings with HTML filtered as in a post and media addresses limited to http(s).
    private static function clean_values($values, &$changed)
    {
        foreach ($values as $key => $value) {
            if (is_array($value) || is_object($value)) {
                $clean = self::clean_values($value, $changed);
            } elseif (!is_string($value) || '' === $value) {
                continue;
            } elseif (in_array($key, ['url', 'thumb', 'placeholder', 'syncUrl'], true)) {
                $clean = preg_match('#^https?://#i', $value) && !preg_match('/[<>"\'\s]/', $value) ? $value : '';
            } elseif ('srcset' === $key) {
                $clean = preg_match('/(?:^|,)\s*(?!https?:\/\/|\s)|[<>"\']/i', $value) ? '' : $value;
            } else {
                $clean = false !== strpos($value, '<') ? wp_kses_post($value) : $value;
            }

            if ($clean !== $value) {
                $changed = true;
                if (is_object($values)) {
                    $values->{$key} = $clean;
                } else {
                    $values[$key] = $clean;
                }
            }
        }

        return $values;
    }

    // Only the template's ID comes from the request; its markup is read from the template server here.
    // Photos in the templates load from Google albums, so there is nothing to download.
    public function template_import()
    {
        self::guard(check_ajax_referer(self::NONCE, '_wpnonce', false));
        self::require_consent();

        $id = absint(wp_unslash($_POST['id'] ?? 0));
        $type = self::type(sanitize_text_field(wp_unslash($_POST['type'] ?? 'patterns')));

        $template = null;
        $body = $id ? self::all_templates($type, 'ID,category,original_content') : null;

        if ($body && !is_wp_error($body) && isset($body->patterns) && is_array($body->patterns)) {
            foreach ($body->patterns as $item) {
                if (isset($item->ID) && absint($item->ID) === $id) {
                    $template = $item;
                    break;
                }
            }
        }

        if (!$template || self::is_pro_template($template)) {
            wp_send_json_error(self::unreachable());
        }

        $content = self::clean_markup($template->original_content ?? '');

        if ('' === trim($content)) {
            wp_send_json_error(self::unreachable());
        }

        wp_send_json_success($content);
    }

    public function template_counts()
    {
        self::guard(check_ajax_referer(self::NONCE, '_wpnonce', false));
        self::require_consent();

        $type = self::type(sanitize_text_field(wp_unslash($_POST['type'] ?? 'patterns')));
        $counts = ['all' => 0, 'categories' => []];

        $body = self::all_templates($type, 'ID,category');

        if (is_wp_error($body)) {
            wp_send_json_error(self::unreachable());
        }

        if (!$body || !isset($body->patterns)) {
            wp_send_json_success($counts);
        }

        foreach ($body->patterns as $template) {
            if (self::is_pro_template($template)) {
                continue;
            }

            $counts['all']++;

            foreach (self::content_categories($template) as $cat) {
                if (!isset($counts['categories'][$cat])) {
                    $counts['categories'][$cat] = ['total' => 0];
                }

                $counts['categories'][$cat]['total']++;
            }
        }

        wp_send_json_success($counts);
    }

    // Template IDs from a favorites list: whole numbers above zero, each once.
    private static function favorite_ids($ids)
    {
        return array_values(array_filter(array_unique(array_map('absint', array_filter((array) $ids, 'is_scalar')))));
    }

    // Each user's own favorites, in their user meta, so one editor cannot change another's. The meta key is fixed here, never built from the request's prefix.
    public function template_favorites()
    {
        self::guard(check_ajax_referer(self::NONCE, '_wpnonce', false));

        $userId = get_current_user_id();

        if (isset($_POST['favorites'])) {
            // phpcs:ignore WordPress.Security.ValidatedSanitizedInput.InputNotSanitized -- JSON string; every decoded value is cast through absint() in favorite_ids().
            $raw = is_string($_POST['favorites']) ? json_decode(wp_unslash($_POST['favorites']), true) : null;

            if (!is_array($raw)) {
                wp_send_json_error('Invalid Request');
            }

            $favorites = [
                'patterns' => self::favorite_ids($raw['patterns'] ?? []),
                'pages'    => self::favorite_ids($raw['pages'] ?? []),
            ];

            update_user_meta($userId, self::FAVORITES_META, $favorites);
        }

        $favorites = get_user_meta($userId, self::FAVORITES_META, true);

        // Until a user saves their own, they see the shared list that earlier versions kept in an option.
        if (!is_array($favorites)) {
            $favorites = get_option(self::FAVORITES_OPTION, ['patterns' => [], 'pages' => []]);
        }

        wp_send_json_success($favorites);
    }
}

new Bpgpb_Templates();
