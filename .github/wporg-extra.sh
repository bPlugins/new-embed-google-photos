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
	guard includes/templates.php 'foreach \(\$body->patterns as \$template\) \{\s*if \(self::is_pro_template\(\$template\)\) \{\s*continue;' "the Template Library counts Pro templates again (TRL-1)"
	# TRL-4 (2026-12-13): the Template Library is this plugin's free-only copy (src/template-library/free/), not bpl-tools' shared one.
	guard src/template-library/TemplateLibrary.js "import BPLTemplateLibrary from './free/TemplateLibrary';" "the Template Library is built from bpl-tools' shared component again, with its Free/Pro access state (TRL-4)"
	guard webpack.config.js 'templateProBadge' "webpack no longer strips the Pro badge styles from template-library.css (TRL-4)"
	report error trl-4 "Pro filter or pricing link in the free Template Library (TRL-4)" 'sidebarAccess|toPricing|pricingUrl|Get Access|setAccess|accessCounts|templateProBadge' 'src/template-library/*'
	# Google (wp.org closure, 1.5.0): only administrators use the connection; requests do not send the site address.
	guard includes/google-api.php "private function verify_admin_request\(\)\s*\{\s*if \(!current_user_can\('manage_options'\)\)" "the Google endpoints are open to non-administrators again (1.5.0)"
	guard includes/templates.php "'user-agent' => 'GalleryForGooglePhotos/'" "template requests use WordPress's User-Agent, which carries the site address, again (1.5.0)"
	# 2026-12-13: the Google access token goes only to Google's media host over HTTPS.
	guard includes/google-api.php 'preg_match\(./\(\^\|\\\.\)googleusercontent\\\.com\$/., \$host\)' "photo downloads no longer check the host before sending the access token"
	# STD-7 (2026-12-13): prefixed shortcode and filter; the old tag is only an alias that never takes another plugin's.
	guard includes/custom-post.php "add_shortcode\('bpgpb_google_photos'" "the prefixed shortcode is gone (STD-7)"
	guard includes/custom-post.php "if \(!shortcode_exists\('google_photos'\)\) \{" "the google_photos alias can replace another plugin's shortcode again (STD-7)"
	guard includes/custom-post.php "shortcode_atts\(\['id' => 0\], \\\$atts, 'bpgpb_google_photos'\)" "the shortcode filter is unprefixed again (STD-7)"
	# Shortcode shows drafts, private and password-protected galleries only to those allowed.
	guard includes/custom-post.php 'if \(post_password_required\(\$post\)\)' "the shortcode shows password-protected galleries again"
	# STD-8 (2026-12-13): the Help & Demos slug is prefixed; old links redirect on admin_menu (WordPress 7.2 404s unknown slugs before admin_init).
	guard includes/admin-menu.php "const PAGE_SLUG = 'bpgpb-help';" "the Help & Demos page slug is unprefixed again (STD-8)"
	guard includes/admin-menu.php "add_action\('admin_menu', \[\\\$this, 'redirectOldMenuSlugs'\], 999\);" "old Help & Demos links no longer redirect before WordPress 404s them (STD-8)"
	# 2026-12-13 (bpl-wporg-ci first run): the Picker session ID is checked before it goes into a Google address.
	guard includes/google-api.php 'if \(!preg_match\(./\^\[A-Za-z0-9_-\]\{1,256\}\$/., \$session_id\)\)' "the Picker session ID is no longer checked before it goes into the Google address"
	# 2026-12-13: the Pro handover stand-in answers only set_basename(), with no licence-check method.
	report error licence-check "can_use_premium_code() is back in the free plugin" 'can_use_premium_code' '*.php'
	# Uninstall cleans every site of a network, not only the first 100.
	guard uninstall.php "get_sites\(\['fields' => 'ids', 'number' => 0\]\)" "uninstall stops after 100 sites again"
}

# Checks on the built plugin.
extra_build() {
	# TRL-4: the built Template Library has no Pro filter, pricing link or Pro styles.
	report error trl-4 "Pro filter or pricing link in the built Template Library (TRL-4)" 'sidebarAccess|toPricing|pricingUrl|Get Access|canImport|setAccess|accessCounts|templateProBadge' 'build/template-library.js' 'build/template-library.css'
	# 2026-12-13: Plyr's and PeekBox's unused CDN, YouTube, Vimeo, Maps and ad addresses stay out of the bundles (webpack.config.js).
	report error remote-media "an unused Plyr or PeekBox address is back in the bundle (see webpack.config.js)" 'cdn\.plyr\.io|i\.ytimg\.com|youtube-nocookie\.com|player\.vimeo\.com|google\.com/maps|noembed\.com|imasdk\.googleapis\.com|go\.aniview\.com' 'build/*.js'
}
