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
            wp_send_json_error(__('This page is out of date. Please reload it and try again.', 'embed-google-photos'));
        }

        if (!current_user_can('edit_posts')) {
            wp_send_json_error(__('Sorry, you are not allowed to do that.', 'embed-google-photos'));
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

        $body = json_decode(wp_remote_retrieve_body($response));

        // An error page or anything else that is not a JSON object is a failed request, never an answer.
        if (200 !== (int) wp_remote_retrieve_response_code($response) || !is_object($body)) {
            return new WP_Error('bpgpb_template_server', self::unreachable());
        }

        return $body;
    }

    // An answer with a template list. Only list items in the expected form are kept, so the code below can rely on it.
    private static function get_templates($url)
    {
        $body = self::get_json($url);

        if (is_wp_error($body)) {
            return $body;
        }

        if (!isset($body->patterns) || !is_array($body->patterns)) {
            return new WP_Error('bpgpb_template_server', self::unreachable());
        }

        $body->patterns = array_values(array_filter($body->patterns, 'is_object'));

        return $body;
    }

    // A text from the template server, cleaned; anything that is not text becomes empty.
    private static function text($value)
    {
        return is_string($value) ? sanitize_text_field($value) : '';
    }

    // A list of texts from the template server, cleaned.
    private static function texts($values)
    {
        return is_array($values) ? array_values(array_filter(array_map([self::class, 'text'], $values), 'strlen')) : [];
    }

    // A web address from the template server: http(s) only, otherwise empty.
    private static function web_url($value)
    {
        return is_string($value) ? esc_url_raw($value, ['http', 'https']) : '';
    }

    // Every template of this plugin, with only the requested fields.
    private static function all_templates($type, $fields)
    {
        return self::get_templates(add_query_arg([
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
        return array_values(array_diff(self::texts($item->category ?? []), ['free', 'pro']));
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

        $categories = [];

        if (isset($body->{$typeFilter}) && is_array($body->{$typeFilter})) {
            $mine = $this->plugin_categories($type);

            // Only the fields the library shows, each cleaned; the rest of the answer is not passed on.
            foreach ($body->{$typeFilter} as $cat) {
                $name = is_object($cat) ? self::text($cat->name ?? '') : '';

                if ('' !== $name && in_array($name, $mine, true)) {
                    $categories[] = [
                        'name'  => $name,
                        'label' => self::text($cat->label ?? ''),
                        'count' => is_scalar($cat->count ?? 0) ? absint($cat->count ?? 0) : 0,
                    ];
                }
            }
        }

        wp_send_json_success([$typeFilter => $categories]);
    }

    private function plugin_categories($type)
    {
        $body = self::all_templates($type, 'category');

        if (is_wp_error($body)) {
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
        $body = self::get_templates(add_query_arg([
            'type'     => $type,
            'start'    => 0,
            'end'      => 10000,
            'limit'    => 10000,
            'plugin'   => self::PLUGIN_SLUG,
            'category' => rawurlencode($category),
            'keywords' => rawurlencode($search),
            'fields'   => 'ID,category,keywords,original_content,thumbnail,title,preview_url',
        ], self::API . '/blocks'));

        if (is_wp_error($body)) {
            wp_send_json_error(self::unreachable());
        }

        wp_send_json_success(self::free_only($body, $pageNumber, $perPage));
    }

    /**
     * Only the templates that work in this plugin; the Pro plugin's are left out before paging.
     * Only the fields the library uses are passed on, each cleaned for what it holds.
     */
    private static function free_only($body, $pageNumber, $perPage)
    {
        $free = [];
        foreach ($body->patterns as $item) {
            if (self::is_pro_template($item)) {
                continue;
            }

            if (self::template_id($item)) {
                $free[] = $item;
            }
        }

        $patterns = [];
        foreach (array_slice($free, ($pageNumber - 1) * $perPage, $perPage) as $item) {
            $title = $item->title ?? '';

            $patterns[] = [
                'ID'               => self::template_id($item),
                // Titles arrive HTML-encoded ("&amp;"); the modal prints them as text.
                'title'            => is_string($title) ? sanitize_text_field(html_entity_decode($title, ENT_QUOTES, 'UTF-8')) : '',
                'category'         => self::content_categories($item),
                'keywords'         => self::texts($item->keywords ?? []),
                'thumbnail'        => self::web_url($item->thumbnail ?? ''),
                'preview_url'      => self::web_url($item->preview_url ?? ''),
                'original_content' => self::clean_markup($item->original_content ?? ''),
            ];
        }

        return ['count' => count($free), 'patterns' => $patterns];
    }

    private static function template_id($item)
    {
        return isset($item->ID) && is_scalar($item->ID) ? absint($item->ID) : 0;
    }

    /**
     * Template markup comes from another server, and the editor previews and inserts it. A template is made of
     * gallery blocks, which save no HTML of their own, so only their block comments are kept, with only the settings
     * this plugin has and values that fit them. Every comment is written again from the checked settings.
     */
    private static function clean_markup($content)
    {
        // The attribute part is WP_Block_Parser's own pattern.
        if (!is_string($content) || !preg_match_all('/<!--\s+wp:bpgpb\/google-photos\s+(?:({(?:(?:[^}]+|}+(?=})|(?!}\s+\/?-->).)*+)?})\s+)?\/-->/s', $content, $blocks, PREG_SET_ORDER)) {
            return '';
        }

        $clean = [];
        foreach ($blocks as $block) {
            // Objects, not arrays, so an empty {} stays {}.
            $attributes = json_decode(empty($block[1]) ? '{}' : $block[1]);
            if (!is_object($attributes)) {
                // Some templates may arrive with escaped quotes. Undone here, before the check, never after it.
                $attributes = json_decode(str_replace('\\"', '"', $block[1]));
            }
            if (!is_object($attributes)) {
                continue;
            }

            $attributes = self::clean_values($attributes, self::setting_rules());
            $clean[]    = '<!-- wp:bpgpb/google-photos ' . (get_object_vars($attributes) ? serialize_block_attributes($attributes) . ' ' : '') . '/-->';
        }

        return implode("\n\n", $clean);
    }

    /**
     * What each block setting may hold. Only these settings are kept, and only with a value that fits: the markup comes
     * from another server and is saved with the post. "[x]" is a list of x; "min..max" is a number.
     */
    private static function setting_rules()
    {
        $on       = 'bool';
        $typo     = [
            'fontFamily' => 'font', 'fontCategory' => 'font', 'fontVariant' => 'variant', 'fontWeight' => 'weight', 'isUploadFont' => $on,
            'fontSize'   => ['desktop' => 'size', 'tablet' => 'size', 'mobile' => 'size'], 'lineHeight' => 'size', 'letterSpace' => 'size',
            'fontStyle'  => 'normal|italic|oblique', 'textTransform' => 'none|capitalize|uppercase|lowercase',
            'textDecoration' => 'auto|underline|overline|line-through|none',
        ];
        $colors   = ['color' => 'color', 'bg' => 'color', 'bgType' => 'solid|gradient', 'gradient' => 'color'];
        $border   = ['width' => 'size', 'style' => 'none|hidden|solid|dotted|dashed|double|groove|ridge|inset|outset', 'color' => 'color', 'side' => 'sides', 'radius' => 'size'];
        $focal    = ['x' => '0..1', 'y' => '0..1'];
        $photo    = [
            'id' => '0..9007199254740991', 'remote' => $on, 'type' => 'image|video', 'url' => 'photo', 'thumb' => 'photo', 'placeholder' => 'photo', 'link' => 'url',
            'srcset' => 'srcset', 'title' => 'text', 'alt' => 'text', 'album' => 'text', 'date' => 'date', 'syncKey' => 'id',
            'width' => '0..100000', 'height' => '0..100000', 'focalPoint' => $focal,
        ];

        return [
            // No cId: it belongs to one gallery, and the editor gives each new one its own.
            'selectedPhotos' => [$photo], 'syncUrl' => 'url', 'keepOnGoogle' => $on, 'sessionId' => 'id',
            'photosType' => 'id', 'favorite' => 'id', 'layoutShow' => 'id', 'albumId' => 'id', 'albumList' => ['text'], 'mediaType' => 'all_media|photo|video',
            'album' => ['title' => 'text', 'isTitle' => $on, 'photosList' => $on, 'albumList' => $on],
            'layout' => 'grid|masonry|carousel|memories', 'hoverEffect' => 'none|zoom|overlay|slide',
            'imageFilter' => 'none|grayscale|sepia|vintage|warm|cool', 'imageFilterHover' => $on, 'kenBurns' => $on, 'kenBurnsSpeed' => '1..120',
            'metaOverlay' => $on, 'showSort' => $on, 'previewLimit' => '0..10000', 'showCountBadge' => $on, 'deepLink' => $on, 'lightboxShare' => $on,
            'sortColors' => $colors, 'sortBorderColor' => 'color', 'sortTypo' => $typo, 'countColors' => $colors, 'countTypo' => $typo,
            'hover' => ['zoom' => '0..100', 'overlayColor' => 'color', 'duration' => '0..10000'],
            'caption' => ['show' => $on, 'source' => 'title|date', 'position' => 'below|overlay'],
            'lightbox' => ['caption' => $on, 'thumbs' => $on, 'download' => $on, 'slideshow' => $on, 'slideshowSpeed' => '500..60000'],
            'video' => ['controls' => $on, 'autoplay' => $on, 'muted' => $on, 'loop' => $on, 'fitToWindow' => $on],
            'captionTypo' => $typo, 'captionColor' => 'color',
            'carousel' => ['autoplay' => $on, 'autoplaySpeed' => '500..60000', 'loop' => $on, 'arrows' => $on, 'dots' => $on],
            'paginationType' => 'none|load_more|pagination', 'perPage' => '1..1000', 'loadMoreText' => 'text',
            'columns' => ['desktop' => '1..12', 'tablet' => '1..12', 'mobile' => '1..12'], 'columnGap' => 'size', 'rowGap' => 'size',
            'coverImage' => ['ratio' => 'ratio'], 'focalPoint' => $focal, 'imgBorder' => $border,
            'loadMoreBtnTypo' => $typo, 'loadMoreBtnColors' => $colors, 'loadMoreBtnBorder' => $border,
            'loadMoreBtnPadding' => ['top' => 'size', 'right' => 'size', 'bottom' => 'size', 'left' => 'size'],
            'showSearch' => $on, 'searchStyle' => 'classic|expandable', 'showVoiceSearch' => $on, 'searchAutocomplete' => $on, 'searchHighlight' => $on,
            'searchResultCount' => $on, 'searchChips' => $on, 'searchIcon' => 'id', 'searchPlaceholder' => 'text', 'searchAlign' => 'left|center|right',
            'searchWidth' => 'size', 'searchHeight' => 'size', 'searchBgColor' => 'color', 'searchTextColor' => 'color', 'searchIconColor' => 'color',
            'searchIconSize' => '1..200', 'searchBorderColor' => 'color', 'searchBorderRadius' => 'size', 'searchBorderWidth' => 'size', 'searchTypo' => $typo,
            // Settings WordPress adds to every block.
            'align' => 'wide|full', 'className' => 'classes', 'lock' => ['move' => $on, 'remove' => $on],
            'metadata' => ['name' => 'text', 'patternName' => 'text', 'categories' => ['text']],
        ];
    }

    // The settings that have a rule, each with a value that fits it; every other one is left out, so the block's default is used.
    private static function clean_values($values, $rules, $nested = false)
    {
        $clean = new stdClass();

        foreach (get_object_vars($values) as $key => $value) {
            if (!isset($rules[$key])) {
                continue;
            }

            $new = self::clean_value($value, $rules[$key]);
            // The typography control saves an empty size as null.
            if (null !== $new || ($nested && null === $value && 'size' === $rules[$key])) {
                $clean->{$key} = $new;
            }
        }

        return $clean;
    }

    // One value checked against its rule. Null when it does not fit.
    private static function clean_value($value, $rule)
    {
        // A font size is one value or one per device.
        if (is_array($rule) && isset($rule['desktop']) && 'size' === $rule['desktop'] && !is_object($value)) {
            $rule = 'size';
        }

        if (is_array($rule)) {
            if (!isset($rule[0])) {
                return is_object($value) ? self::clean_values($value, $rule, true) : null;
            }
            if (!is_array($value)) {
                return null;
            }

            $list = [];
            foreach ($value as $item) {
                $saved = $item;
                $item  = self::clean_value($item, $rule[0]);
                if (null !== $item && !self::is_refused_photo($saved, $item, $rule[0])) {
                    $list[] = $item;
                }
            }
            return $list;
        }

        if ('bool' === $rule) {
            return is_bool($value) ? $value : null;
        }

        if (preg_match('/^([\d.]+?)\.\.(\d+)$/D', $rule, $range)) {
            if (!is_int($value) && !is_float($value) && !(is_string($value) && preg_match('/^\d{1,16}(?:\.\d{1,16})?$/D', $value))) {
                return null;
            }
            $number = $value + 0;
            return $number >= $range[1] && $number <= $range[2] ? $number : null;
        }

        // Sizes and font weights are saved as numbers too.
        if (in_array($rule, ['size', 'weight', 'variant'], true) && (is_int($value) || is_float($value))) {
            return abs($value) <= 10000 ? $value : null;
        }

        if (!is_string($value)) {
            return null;
        }

        return '' === $value ? '' : self::clean_text($value, $rule);
    }

    // A text setting that is not empty, checked against its rule. Null when it does not fit.
    private static function clean_text($value, $rule)
    {
        $patterns = [
            'id'     => '/^[A-Za-z0-9_-]{1,256}$/D',
            'weight' => '/^(?:normal|bold|[1-9]00i?)$/D',
            'variant' => '/^(?:normal|bold|regular|italic|[1-9]00i?)$/D',
            'font'   => '/^[\p{L}\p{N} ,._-]{1,200}$/uD',
            'sides'  => '/^(?:all|(?:top|right|bottom|left)(?:Top|Right|Bottom|Left){0,3})$/D',
            'ratio'  => '/^\d{1,2}:\d{1,2}$/D',
            'date'   => '/^\d{4}-\d{2}-\d{2}(?:T\d{2}:\d{2}(?::\d{2}(?:\.\d{1,9})?)?(?:Z|[+-]\d{2}:\d{2})?)?$/D',
        ];
        $length            = '-?(?:\d{1,5}(?:\.\d{1,10})?|\.\d{1,10})(?:px|%|r?em|v[wh]|ch|pt)?|var\(--[\w-]{1,100}\)';
        $patterns['size']  = '/^(?:' . $length . ')(?: (?:' . $length . ')){0,3}$/D';

        if (isset($patterns[$rule])) {
            return preg_match($patterns[$rule], $value) ? $value : null;
        }

        switch ($rule) {
            case 'text':
                return sanitize_text_field($value);
            case 'color':
                return self::is_color($value) ? $value : null;
            case 'url':
                return self::clean_url($value);
            case 'photo':
                return self::clean_photo_url($value);
            case 'srcset':
                foreach (preg_split('/,\s+/', $value) as $candidate) {
                    if (!preg_match('/^(\S+) \d{1,6}(?:\.\d{1,3})?[wx]$/D', $candidate, $part) || self::clean_photo_url($part[1]) !== $part[1]) {
                        return '';
                    }
                }
                return $value;
            case 'classes':
                return implode(' ', array_filter(array_map('sanitize_html_class', explode(' ', $value))));
        }

        // The rest are lists of the values a setting offers.
        return in_array($value, explode('|', $rule), true) ? $value : null;
    }

    // A complete http(s) address, or an empty text.
    private static function clean_url($url)
    {
        if (!preg_match('#^https?://[^/]#i', $url) || preg_match('/[<>"\'\s\\\\]/', $url)) {
            return '';
        }
        return esc_url_raw($url, ['http', 'https']);
    }

    // Photos in templates come from Google albums only, as the readme says.
    private static function clean_photo_url($url)
    {
        return preg_match('#^https://[a-z0-9-]+\.googleusercontent\.com/#i', $url) ? self::clean_url($url) : '';
    }

    // A photo whose address was not accepted would be an empty box in the gallery: the whole photo is left out.
    private static function is_refused_photo($saved, $clean, $rule)
    {
        if (!isset($rule['url']) || 'photo' !== $rule['url']) {
            return false;
        }
        return empty($clean->url) && (!empty($saved->url) || empty($clean->thumb));
    }

    // The same check as isColor() in src/utils/safeColor.js: a color or a gradient, never something that loads a file.
    private static function is_color($value)
    {
        if (preg_match('/^(?:#(?:[0-9a-f]{3,4}|[0-9a-f]{6}|[0-9a-f]{8})|[a-z]+)$/iD', $value)) {
            return true;
        }
        if (strlen($value) > 2000 || !preg_match('#^[\w .,%/\#()+*-]+$#D', $value) || preg_match('#/\*|\*/#', $value)) {
            return false;
        }

        $depth = 0;
        foreach (str_split($value) as $char) {
            $depth += '(' === $char ? 1 : (')' === $char ? -1 : 0);
            if ($depth < 0) {
                return false;
            }
        }

        if (0 !== $depth || !preg_match_all('/([\w-]*)\s*\(/', $value, $names, PREG_OFFSET_CAPTURE) || 0 !== $names[0][0][1]) {
            return false;
        }
        foreach ($names[1] as $name) {
            if (!preg_match('/^(?:rgba?|hsla?|hwb|lab|lch|oklab|oklch|color|color-mix|light-dark|calc|var|(?:repeating-)?(?:linear|radial|conic)-gradient)$/iD', $name[0])) {
                return false;
            }
            if ('var' === strtolower($name[0]) && !preg_match('/^var\(\s*--[\w-]+\s*[,)]/i', substr($value, $name[1]))) {
                return false;
            }
        }

        return true;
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

        if ($body && !is_wp_error($body)) {
            foreach ($body->patterns as $item) {
                if (self::template_id($item) === $id) {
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

        foreach ($body->patterns as $template) {
            if (self::is_pro_template($template) || !self::template_id($template)) {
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
            $raw = is_string($_POST['favorites']) ? json_decode(sanitize_text_field(wp_unslash($_POST['favorites'])), true) : null;

            if (!is_array($raw)) {
                wp_send_json_error(__('This page is out of date. Please reload it and try again.', 'embed-google-photos'));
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
            $favorites = (array) get_option(self::FAVORITES_OPTION, []);
            $favorites = [
                'patterns' => self::favorite_ids($favorites['patterns'] ?? []),
                'pages'    => self::favorite_ids($favorites['pages'] ?? []),
            ];
        }

        wp_send_json_success($favorites);
    }
}

new Bpgpb_Templates();
