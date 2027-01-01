# .github/wporg-extra.sh: this plugin's own rules for bpl-wporg-ci (bash, optional).
# Sourced after the shared checks. Available helpers:
#   report <error|warning> <rule-id> <message> <perl-regex> <git-pathspecs...>   (extra_source)
#   report <error|warning> <rule-id> <message> <grep -E regex> <file-globs...>   (extra_build)
#   guard <file> <perl-regex> <message>    error when a fix's code is gone from the file (extra_source)
#   annotate <error|warning> <file> <line> <message>
# Variables: SLUG, MAIN_FILE, TEXT_DOMAIN, OWN_PHP, JS_SRC; in extra_build also DIR (the build).

# Checks on the git checkout.
extra_source() {
	# Regression guards: one line per fixed bug, so it never comes back.
	# guard inc/Admin.php 'check_ajax_referer\(\s*.myp_save' "settings save lost its nonce check (1.2.1)"

	# Template Library (wp.org closure, 1.5.0): nothing reaches templates.bplugins.com until an administrator connects it.
	guard includes/templates.php 'private static function require_consent\(\)\s*\{\s*if \(!self::has_consent\(\)\)' "the Template Library no longer checks the Connect consent (1.5.0)"
	guard includes/templates.php "if \(!current_user_can\('manage_options'\)\) \{\s*wp_send_json_error\(__\('Only an administrator can connect" "anyone but an administrator can connect the Template Library again (1.5.0)"
	# TRL-1 / TRL-3 (2026-12-13): Pro-plugin templates are never listed, counted or imported by the free plugin.
	guard includes/templates.php 'foreach \(\$body->patterns as \$item\) \{\s*if \(self::is_pro_template\(\$item\)\) \{\s*continue;' "the Template Library lists Pro templates again (TRL-1, TRL-3)"
	guard includes/templates.php 'if \(!\$template \|\| self::is_pro_template\(\$template\)\) \{\s*wp_send_json_error\(self::unreachable\(\)\);' "a Pro template can be imported, or gets its own message, again (TRL-1)"
	guard includes/templates.php 'foreach \(\$body->patterns as \$template\) \{\s*if \(self::is_pro_template\(\$template\) \|\| !self::template_id\(\$template\)\) \{\s*continue;' "the Template Library counts Pro templates again (TRL-1)"
	# TRL-4 (2026-12-13): the Template Library is this plugin's free-only copy (src/template-library/free/), not bpl-tools' shared one.
	guard src/template-library/TemplateLibrary.js "import BPLTemplateLibrary from './free/TemplateLibrary';" "the Template Library is built from bpl-tools' shared component again, with its Free/Pro access state (TRL-4)"
	guard webpack.config.js 'templateProBadge' "webpack no longer strips the Pro badge styles from template-library.css (TRL-4)"
	report error trl-4 "Pro filter or pricing link in the free Template Library (TRL-4)" 'sidebarAccess|toPricing|pricingUrl|Get Access|setAccess|accessCounts|templateProBadge' 'src/template-library/*'
	# Google (wp.org closure, 1.5.0): only administrators use the connection; requests do not send the site address.
	guard includes/google-api.php "private function verify_admin_request\(\)\s*\{\s*if \(!current_user_can\('manage_options'\)\)" "the Google endpoints are open to non-administrators again (1.5.0)"
	guard includes/templates.php "'user-agent' => 'GalleryForGooglePhotos/'" "template requests use WordPress's User-Agent, which carries the site address, again (1.5.0)"
	# 2026-12-13: the Google access token goes only to Google's media host over HTTPS.
	guard includes/google-api.php 'preg_match\(./\(\^\|\\\.\)googleusercontent\\\.com\$/D., \$host\)' "photo downloads no longer check the host before sending the access token"
	# 1.6.0 (SEC-15): only known template settings with fitting values are kept, and nothing is changed after the check.
	guard includes/templates.php 'self::clean_values\(\$attributes, self::setting_rules\(\)\)' "template settings are no longer checked against the list of allowed settings (SEC-15)"
	guard src/template-library/free/Templates.js 'parse\(markup\)' "template markup is changed after the PHP check again (SEC-15)"
	guard includes/GooglePhotos.php "add_action\('admin_init', \['Bpgpb_Google_Photos', 'clean_stored_token'\]\)" "the raw Google answer saved by 1.5.0 stays in the database again (SEC-15)"
	guard embed-google-photos.php 'foreach \(wp_get_active_and_valid_plugins\(\)' "the search for Pro builds a plugin path by itself again (STD-5)"
	guard includes/album-link.php "'complete' => \\\$this->is_complete" "an album read only in part removes photos and alt texts again (1.6.0)"
	guard src/utils/syncAlbum.js 'albumPhotos\.isPartial \|\|' "an album read only in part removes photos and alt texts again (1.6.0)"
	report error raw-translation "a translated text reaches the dashboard's HTML unchecked; wrap it in safeText() (SEC-3)" 'body: __\(|^\s+__\(.(Security|Fixed|New|Improved)' 'src/admin/utils/data.js'
	guard src/Components/Frontend/Gallery.js 'labels: lightboxTexts\(\)' "the lightbox texts are English only again (STD-4)"
	guard includes/templates.php "case 'photo':\s*return self::clean_photo_url" "template photos from any host are accepted again (PRV-3)"
	guard src/Components/Backend/Edit.js 'if \(!cId \|\| isTaken\)' "opening a post gives its galleries a new ID again (1.6.0)"
	guard includes/google-api.php "'redirection' => 0,\s*'headers'\s*=> self::is_media_host" "a redirected photo download sends the access token to another host again (1.6.0)"
	guard includes/google-api.php "'stream'\s*=> true" "photo downloads are held in memory and need WP_Filesystem again: fatal on hosts without direct file access (1.6.0)"
	guard includes/google-api.php 'if \(\$items && !\$photos\)' "an import that saves nothing reports success again (1.6.0)"
	guard uninstall.php 'if \(\$bpgpb_all_opted_in\)' "uninstall deletes user data of network sites that did not opt in again (1.6.0)"
	guard includes/google-api.php 'Bpgpb_Google_Photos::clean_token\(\(new Bpgpb_Google_Photos' "a stored Google token is used unchecked again (1.6.0)"
	guard includes/google-api.php '\$pages < self::MAX_PICKER_PAGES' "the photo import can loop forever again (1.6.0)"
	guard includes/templates.php "200 !== \(int\) wp_remote_retrieve_response_code\(\\\$response\) \|\| !is_object" "a template server error passes as an answer again (1.6.0)"
	guard includes/templates.php "'preview_url'\s*=> self::web_url\(" "template links reach the editor unchecked again (1.6.0)"
	# [google_photos] stays registered so galleries already embedded keep rendering (owner's decision, 2026-12-13); [bpgpb_google_photos] is its prefixed twin (1.6.0).
	guard includes/custom-post.php "add_shortcode\('google_photos'" "the [google_photos] shortcode is gone; existing embeds would stop rendering"
	guard includes/custom-post.php "add_shortcode\('bpgpb_google_photos'" "the prefixed [bpgpb_google_photos] shortcode is gone (STD-7)"
	guard includes/custom-post.php "shortcode_atts\(\['id' => 0\], \\\$atts, 'bpgpb_google_photos'\)" "the shortcode filter is unprefixed again (STD-7)"
	# Shortcode shows drafts, private and password-protected galleries only to those allowed.
	guard includes/custom-post.php 'if \(post_password_required\(\$post\)\)' "the shortcode shows password-protected galleries again"
	# STD-8 (2026-12-13): the Help & Demos slug is prefixed; old links redirect on admin_menu (WordPress 7.2 404s unknown slugs before admin_init).
	guard includes/admin-menu.php "const PAGE_SLUG = 'bpgpb-help';" "the Help & Demos page slug is unprefixed again (STD-8)"
	guard includes/admin-menu.php "add_action\('admin_menu', \[\\\$this, 'redirectOldMenuSlugs'\], 999\);" "old Help & Demos links no longer redirect before WordPress 404s them (STD-8)"
	# 2026-12-13 (bpl-wporg-ci first run): the Picker session ID is checked before it goes into a Google address.
	guard includes/google-api.php 'if \(!self::is_session_id\(\$session_id\)\)' "the Picker session ID is no longer checked before it goes into the Google address"
	guard includes/google-api.php 'preg_match\(./\^\[A-Za-z0-9_-\]\{1,256\}\$/D., \$session_id\)' "the Picker session ID may hold more than letters, digits, - and _ again"
	# 2026-12-13: the Pro handover stand-in answers only set_basename(), with no licence-check method.
	report error licence-check "can_use_premium_code() is back in the free plugin" 'can_use_premium_code' '*.php'
	# 1.6.0: Pro declares the same classes; a class or function in the main file is declared before its early return, a fatal error with both active (STD-8).
	report error main-file-class "a class or function is declared in the main plugin file; move it to includes/ (STD-8)" '^\s*(final\s+|abstract\s+)?(class|function)\s+\w' 'embed-google-photos.php'
	# 1.6.0: array input, remote markup, Google's answers and colors.
	guard includes/templates.php "is_string\(\\\$_POST\['favorites'\]\)" "array input crashes the favorites action again (SEC-2)"
	guard includes/templates.php "json_decode\(sanitize_text_field\(wp_unslash\(\\\$_POST\['favorites'\]" "the favorites list is decoded before it is sanitized again (audit of 1.5.2)"
	guard includes/album-link.php "is_string\(\\\$_POST\['url'\]\)" "array input crashes the album action again (SEC-2)"
	guard includes/templates.php 'self::clean_markup\(\$template->original_content' "imported template markup is no longer cleaned (SEC-9)"
	guard includes/templates.php 'self::clean_markup\(\$item->original_content' "previewed template markup is no longer cleaned (SEC-9)"
	guard includes/google-api.php 'self::clean_picker_uri\(' "the picker address from Google is no longer checked (SEC-15)"
	guard includes/GooglePhotos.php 'set_transient\(self::FAILED_TRANSIENT' "a failed token renewal is retried on every block again (SVC-1)"
	# WordPress.org review (2026-12-29): Google's token answer is validated and sanitized before it is stored.
	guard includes/GooglePhotos.php "'access_token' => sanitize_text_field\(\\\$access_token\)" "Google's access token is stored without sanitizing again"
	guard includes/GooglePhotos.php '\$new_token = self::clean_token\(' "the renewed Google token is stored unchecked again"
	guard includes/google-api.php 'Bpgpb_Google_Photos::clean_token\(\$answer\)' "the first Google token is stored unchecked again"
	guard src/Components/Common/Style.js 'withSafeColors\(withTextSettings\(styleAttributes\)\)' "block colors reach the CSS unchecked again (SEC-4)"
	# 1.6.0: saved text cannot leave the JSON, saved IDs cannot break the selector, links open only http(s) (SEC-3).
	guard src/render.php 'wp_json_encode\( \$bpgpb_view_attributes, JSON_HEX_TAG \| JSON_HEX_AMP \| JSON_HEX_APOS \| JSON_HEX_QUOT \)' "the gallery's JSON is printed without the hex flags again: stored XSS (SEC-3)"
	guard src/render.php "preg_replace\( '/\[\^A-Za-z0-9_-\]/', '', \(string\) \\\$attributes\['cId'\]" "the gallery ID is no longer cleaned (SEC-3)"
	guard src/Components/Frontend/Gallery.js 'CSS\.escape\(group\)' "the lightbox selector uses the saved ID unescaped again (SEC-3)"
	report error link-url "a gallery link takes a saved address unchecked again (SEC-3)" 'href=\{media\}' 'src/Components/Frontend/*.js'
	guard includes/custom-post.php "'rest_controller_class' => 'Bpgpb_Gallery_REST_Controller'" "visitors can list galleries over REST again (SEC-5)"
	# 1.6.0 (31 December): the same mistakes, everywhere they could come back.
	guard includes/GooglePhotos.php "delete_option\('bbb_access_token'\)" "the raw token of versions 1.0.1 to 1.0.7 stays in the database again"
	guard includes/google-api.php "strtolower\(\(string\) wp_parse_url\(\\\$url, PHP_URL_HOST\)\)" "the media host check depends on upper and lower case again"
	guard includes/google-api.php "'saved' => \\\$is_connected" "Disconnect disappears after Google ended the access again"
	report error raw-reject "a rejected request is shown without errorText(); React stops on an object" 'err\.message \|\| err|\(e && e\.message\)' 'src/*.js'
	report error raw-gap "the carousel gap loses its unit again" 'parseInt\(columnGap' 'src/*.js'
	report error uninstall-function "uninstall.php declares a named function: deleting two copies at once is fatal" '^\s*function\s+\w' 'uninstall.php'
	# 1.6.0 (31 December, second report).
	report error corner-radius "the Pro list names the corner radius, which free has (RDM-1)" 'Corner Radius' 'src/admin/*.js'
	report error album-id-length "the spare album reader accepts an ID of any length again" 'pw/\[A-Za-z0-9_-\]\+' 'includes/album-link.php'
	guard src/Components/Common/Style.js 'limited\(searchIconSize' "a typed search icon size can make the page extremely wide again"
	# 1.6.0 (1 January): a number or an object where a text belongs stopped the block in the editor.
	guard src/Components/Frontend/Gallery.js 'withPhotoTexts\(savedPhotos\)' "a photo title that is no text stops the gallery again"
	guard src/Components/Backend/Settings/Settings.js 'withPhotoTexts\(savedPhotos\)' "a photo field that is no text stops the editor panels again"
	guard src/Components/Backend/Settings/FocalPoint.js 'toText\(coverImage\.ratio\)' "a ratio that is no text stops the editor again"
	guard src/utils/textSettings.js "TEXT_KEYS = \[[^]]*'radius'" "a border radius that is no text stops the editor again"
	# Uninstall cleans every site of a network, not only the first 100.
	guard uninstall.php "get_sites\(\['fields' => 'ids', 'number' => 0\]\)" "uninstall stops after 100 sites again"
}

# Checks on the built plugin.
extra_build() {
	# TRL-4: the built Template Library has no Pro filter, pricing link or Pro styles.
	report error trl-4 "Pro filter or pricing link in the built Template Library (TRL-4)" 'sidebarAccess|toPricing|pricingUrl|Get Access|canImport|setAccess|accessCounts|templateProBadge' 'build/template-library.js' 'build/template-library.css'
	# 1.6.0: no sale CSS or other plugins' icon color, and no wp-edit-post or wp-editor in the block's own script (Widgets screen).
	report error unused-css "unused shared styles are back in the build (TRL-4, STD-7)" 'onSale|bPlNowEditing|bPlVideoModal|bPlBlockIcon' 'build/*.css'
	report error unused-shared "unused shared code or styles are back in the build (LIB-4)" 'sanitizeFile|bPlColorPopover|components-datetime' 'build/*.css' 'build/*.js'
	# 1.6.0: no padlock in the dashboard or Template Library; library variables and keyframes stay scoped (TRL-4, STD-7).
	report error padlock "a padlock icon is back in the build (TRL-4)" '1[01]V7a[45] [45] 0 0 ?1' 'build/admin-dashboard.js' 'build/template-library.js'
	report error global-library-css "a library's :root variables or unprefixed keyframes are back (STD-7)" ':root\{--swiper|@(-webkit-)?keyframes (swiper|plyr|peekbox)' 'build/view*.css' 'build/index*.css'
	report error library-selector "a Plyr or Swiper rule reaches other players or sliders on the page again (STD-7)" '(^|[},])\.(plyr|swiper\{)' 'build/view*.css' 'build/index*.css'
	report error widgets-editor "the block's script needs wp-editor or wp-edit-post again; the Widgets screen warns (STD-1)" "wp-edit(or|-post)'" 'build/index.asset.php'
	# 2026-12-13: Plyr's and PeekBox's unused CDN, YouTube, Vimeo, Maps and ad addresses stay out of the bundles (webpack.config.js).
	report error remote-media "an unused Plyr or PeekBox address is back in the bundle (see webpack.config.js)" 'cdn\.plyr\.io|i\.ytimg\.com|youtube-nocookie\.com|player\.vimeo\.com|google\.com/maps|noembed\.com|imasdk\.googleapis\.com|go\.aniview\.com' 'build/*.js'
}
