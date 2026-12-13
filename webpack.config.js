const path = require('path');
const { NormalModuleReplacementPlugin } = require('webpack');
const defaultConfig = require('@wordpress/scripts/config/webpack.config');
const ESLintPlugin = require('eslint-webpack-plugin');

// Drop the RTL stylesheet generation we don't ship.
const plugins = defaultConfig.plugins.filter((p) => {
	if (
		Object.values(p).length === 2 &&
		Object.values(p)?.[1]?.filename &&
		Object.values(p)?.[1]?.filename === '[name]-rtl.css'
	) {
		return false;
	}
	return true;
});

/**
 * Takes the Google Fonts `@import` out of the built CSS.
 *
 * The shared styles (bpl-tools, read-only here) may import fonts from fonts.googleapis.com. The
 * plugin uses the system font stack instead, and no page asks Google for fonts.
 */
class StripGoogleFontsImport {
	apply(compiler) {
		const { Compilation, sources } = compiler.webpack;

		compiler.hooks.thisCompilation.tap('StripGoogleFontsImport', compilation => {
			compilation.hooks.processAssets.tap({ name: 'StripGoogleFontsImport', stage: Compilation.PROCESS_ASSETS_STAGE_OPTIMIZE_SIZE + 1 }, assets => {
				Object.keys(assets).filter(name => name.endsWith('.css')).forEach(name => {
					const css = assets[name].source().toString();
					const stripped = css.replace(/@import\s+url\(\s*["']?https?:\/\/fonts\.googleapis\.com[^)]*\)\s*;?/g, '');

					if (stripped !== css) {
						compilation.updateAsset(name, new sources.RawSource(stripped));
					}
				});
			});
		});
	}
}

/**
 * Keeps the shared editor styles (bpl-tools, read-only here) inside this plugin's own controls.
 *
 * bpl-tools ships spacing helpers such as `.mt20` and a few rules for the whole editor. In the
 * editor stylesheet (`index.css`) the helpers are limited to this plugin's panels and the pop-overs
 * its controls open, the full-width rule to this block, and the editor width override is dropped.
 * `:where()` keeps each rule's specificity as it was.
 */
class ScopeSharedEditorCss {
	apply(compiler) {
		const { Compilation, sources } = compiler.webpack;
		const postcss = require('postcss');
		const scope = ':where(.bPlPanelBody, .bPlTabPanel, .bpgpbPanelBody, .components-popover)';
		const isHelper = selector => /^\.(mt|mb|ml|mr|gap)\d+$/.test(selector.trim());

		const scopeRule = rule => {
			const selectors = rule.selectors.map(s => s.trim());

			if ('.edit-post-visual-editor .editor-styles-wrapper' === selectors.join(',')) {
				rule.remove();
			} else if (selectors.every(s => /\[data-align=full\]$/.test(s) && /^\.(block-editor-block-list__block|wp-block)\[/.test(s))) {
				rule.selectors = ['.wp-block-bpgpb-google-photos[data-align=full]'];
			} else if (selectors.every(isHelper) || '.components-button.has-icon .dashicon' === selectors.join(',')) {
				rule.selectors = selectors.map(s => `${scope} ${s}`);
			}
		};

		compiler.hooks.thisCompilation.tap('ScopeSharedEditorCss', compilation => {
			compilation.hooks.processAssets.tap({ name: 'ScopeSharedEditorCss', stage: Compilation.PROCESS_ASSETS_STAGE_OPTIMIZE_SIZE + 2 }, assets => {
				if (!assets['index.css']) {
					return;
				}
				const root = postcss.parse(assets['index.css'].source().toString());
				root.walkRules(scopeRule);
				compilation.updateAsset('index.css', new sources.RawSource(root.toString()));
			});
		});
	}
}

/**
 * Takes the Template Library's All / Free / Pro filter and "Get Access" styles out of `template-library.css`.
 *
 * The shared library (bpl-tools, read-only here) styles them for plugins that list Pro templates. This free
 * plugin lists only templates it can import (see `freeTemplateLibrary` below), so those rules are dropped.
 */
class StripTemplateAccessCss {
	apply(compiler) {
		const { Compilation, sources } = compiler.webpack;
		const postcss = require('postcss');
		const isAccess = selector => /\.sidebarAccess\b|\.toPricing\b|\.is-pro\b/.test(selector);

		compiler.hooks.thisCompilation.tap('StripTemplateAccessCss', compilation => {
			compilation.hooks.processAssets.tap({ name: 'StripTemplateAccessCss', stage: Compilation.PROCESS_ASSETS_STAGE_OPTIMIZE_SIZE + 3 }, assets => {
				if (!assets['template-library.css']) {
					return;
				}
				const root = postcss.parse(assets['template-library.css'].source().toString());
				root.walkRules(rule => {
					const kept = rule.selectors.filter(s => !isAccess(s));
					if (!kept.length) {
						rule.remove();
					} else if (kept.length !== rule.selectors.length) {
						rule.selectors = kept;
					}
				});
				root.walkAtRules(at => {
					if (at.nodes && !at.nodes.length) {
						at.remove();
					}
				});
				compilation.updateAsset('template-library.css', new sources.RawSource(root.toString()));
			});
		});
	}
}

/**
 * Builds the Template Library with this plugin's free-only sidebar and template grid.
 *
 * The shared library (bpl-tools v2.3.0, read-only here) has an All / Free / Pro filter and turns a template it
 * cannot import into a "Get Access" link to a pricing page. This plugin's server sends only templates that work
 * here (includes/templates.php), so `src/template-library/free/` holds copies without either, and they are used
 * in place of the shared ones. Other plugins that use bpl-tools are not affected.
 */
const freeTemplateLibrary = new NormalModuleReplacementPlugin(/^\.\/(Sidebar|Templates)$/, resource => {
	if (/bpl-tools[\\/]TemplateLibrary[\\/]Components$/.test(resource.context)) {
		resource.request = path.resolve(__dirname, 'src/template-library/free', resource.request.slice(2) + '.js');
	}
});

/**
 * Puts the ABSPATH guard at the top of every generated `*.asset.php`.
 *
 * WordPress.org asks that no PHP file in a plugin can be opened directly by URL. wp-scripts writes these
 * files fresh on each build, so the guard is added here rather than by hand.
 */
class AssetPhpAbspathGuard {
	apply(compiler) {
		const { Compilation, sources } = compiler.webpack;
		const guard = "<?php if ( ! defined( 'ABSPATH' ) ) { exit; } ";

		compiler.hooks.thisCompilation.tap('AssetPhpAbspathGuard', compilation => {
			compilation.hooks.processAssets.tap({ name: 'AssetPhpAbspathGuard', stage: Compilation.PROCESS_ASSETS_STAGE_REPORT }, assets => {
				Object.keys(assets).filter(name => name.endsWith('.asset.php')).forEach(name => {
					const php = assets[name].source().toString();

					if (php.startsWith('<?php ') && !php.includes("defined( 'ABSPATH' )")) {
						compilation.updateAsset(name, new sources.RawSource(guard + php.slice('<?php '.length)));
					}
				});
			});
		});
	}
}

module.exports = {
	...defaultConfig,
	entry: {
		...defaultConfig.entry(),
		'admin-dashboard': './src/admin/dashboard.js',
		'template-library': './src/template-library/index.js',
	},
	module: {
		...defaultConfig.module,
		rules: [
			...defaultConfig.module.rules,
			{
				// The shared typography helper (bpl-tools, read-only here) also builds a Google Fonts link.
				// This plugin never prints that link, so the address is left out of the build.
				test: /bpl-tools[\\/]utils[\\/]getCSS\.js$/,
				loader: 'string-replace-loader',
				options: {
					search: 'https://fonts.googleapis.com/css2?family=',
					replace: '',
					strict: true
				}
			},
			{
				// Plyr plays only the gallery's own video files here (src/Components/Frontend/Gallery.js passes its icon
				// sprite and blank video from assets/plyr/). Its default CDN files, YouTube and Vimeo players and
				// advertising add-on are never used, so their addresses are left out of the build.
				test: /node_modules[\\/]plyr[\\/]dist[\\/]plyr\.mjs$/,
				loader: 'string-replace-loader',
				options: {
					multiple: [
						{ search: 'iconUrl: "https://cdn.plyr.io/3.8.5/plyr.svg",', replace: 'iconUrl: "",', strict: true },
						{ search: 'blankVideo: "https://cdn.plyr.io/static/blank.mp4",', replace: 'blankVideo: "",', strict: true },
						{ search: 'sdk: "https://player.vimeo.com/api/player.js",', replace: 'sdk: "",', strict: true },
						{ search: 'iframe: "https://player.vimeo.com/video/{0}?{1}",', replace: 'iframe: "",', strict: true },
						{ search: 'api: "https://vimeo.com/api/oembed.json?url={0}"', replace: 'api: ""', strict: true },
						{ search: 'sdk: "https://www.youtube.com/iframe_api",', replace: 'sdk: "",', strict: true },
						{ search: 'api: "https://noembed.com/embed?url=https://www.youtube.com/watch?v={0}"', replace: 'api: ""', strict: true },
						{ search: 'googleIMA: { sdk: "https://imasdk.googleapis.com/js/sdkloader/ima3.js" }', replace: 'googleIMA: { sdk: "" }', strict: true },
						// No YouTube or Vimeo provider: every source is played as an HTML5 video.
						{ search: String.raw`	if (/^(?:https?:\/\/)?(?:www\.)?(?:youtube\.com|youtube-nocookie\.com|youtu\.?be)\/.+$/.test(url)) return providers.youtube;`, replace: '', strict: true },
						{ search: String.raw`	if (/^https?:\/\/player.vimeo.com\/video\/\d{0,9}(?=\b|\/)/.test(url)) return providers.vimeo;`, replace: '', strict: true },
						{ search: '	if (config.noCookie) return "https://www.youtube-nocookie.com";', replace: '', strict: true },
						{ search: '	if (window.location.protocol === "http:") return "http://www.youtube.com";', replace: '', strict: true },
						{ search: 'const posterSrc = (s) => `https://i.ytimg.com/vi/${videoId}/${s}default.jpg`;', replace: 'const posterSrc = () => "";', strict: true },
						{ search: 'return `https://go.aniview.com/api/adserver6/vast/?${buildUrlParams({', replace: 'return `?${buildUrlParams({', strict: true }
					]
				}
			},
			{
				// PeekBox (bPlugins' lightbox) is given only images and the gallery's own video players here
				// (type 'image' and 'html' in src/Components/Frontend/Gallery.js), never an iframe. Its YouTube,
				// Vimeo and Google Maps embed support is never used, so those addresses are left out of the build.
				test: /node_modules[\\/]peekbox[\\/]dist[\\/]peekbox\.js$/,
				loader: 'string-replace-loader',
				options: {
					multiple: [
						{ search: 'var DEFAULT_FRAME_HOSTS = [\n\t"www.youtube-nocookie.com/embed",\n\t"www.youtube.com/embed",\n\t"player.vimeo.com/video",\n\t"www.google.com/maps/embed",\n\t"maps.google.com/maps"\n];', replace: 'var DEFAULT_FRAME_HOSTS = [];', strict: true },
						{ search: 'var YT_HOSTS = /* @__PURE__ */ new Set([\n\t"youtube.com",\n\t"www.youtube.com",\n\t"m.youtube.com",\n\t"youtube-nocookie.com",\n\t"www.youtube-nocookie.com",\n\t"youtu.be"\n]);', replace: 'var YT_HOSTS = /* @__PURE__ */ new Set();', strict: true },
						{ search: 'var VIMEO_HOSTS = /* @__PURE__ */ new Set([\n\t"vimeo.com",\n\t"www.vimeo.com",\n\t"player.vimeo.com"\n]);', replace: 'var VIMEO_HOSTS = /* @__PURE__ */ new Set();', strict: true },
						{ search: 'return `https://www.youtube-nocookie.com/embed/${encodeURIComponent(video.id)}?${q}`;', replace: 'return "";', strict: true },
						{ search: 'return `https://player.vimeo.com/video/${encodeURIComponent(video.id)}?${q}`;', replace: 'return "";', strict: true },
						{ search: 'youtube: "https://www.youtube-nocookie.com",\n\tvimeo: "https://player.vimeo.com"', replace: 'youtube: "",\n\tvimeo: ""', strict: true }
					]
				}
			},
			{
				// The shared library's pricing address default; this plugin's Template Library has no pricing link.
				test: /bpl-tools[\\/]TemplateLibrary[\\/]index\.js$/,
				loader: 'string-replace-loader',
				options: {
					multiple: [
						{ search: "pricingUrl = 'https://bplugins.com/pricing/',", replace: '', strict: true },
						{ search: 'pricingUrl,', replace: '', strict: true },
						// Only the shared grid read canImport, to send a template it could not import to the pricing page.
						{ search: 'canImport,', replace: '', flags: 'g', strict: true }
					]
				}
			}
		]
	},
	plugins: [
		...plugins,
		new ESLintPlugin(),
		new StripGoogleFontsImport(),
		new ScopeSharedEditorCss(),
		new StripTemplateAccessCss(),
		freeTemplateLibrary,
		new AssetPhpAbspathGuard()
	],
	optimization: {},
};
