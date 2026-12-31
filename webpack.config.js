const path = require('path');
const defaultConfig = require('@wordpress/scripts/config/webpack.config');
const ESLintPlugin = require('eslint-webpack-plugin');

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
 * bpl-tools ships spacing helpers such as `.bPlMT20`. In the
 * editor stylesheet (`index.css`) the helpers are limited to this plugin's panels and the pop-overs
 * its controls open (never every `.components-popover`).
 * `:where()` keeps each rule's specificity as it was.
 */
class ScopeSharedEditorCss {
	apply(compiler) {
		const { Compilation, sources } = compiler.webpack;
		const postcss = require('postcss');
		const scope = ':where(.bPlPanelBody, .bPlTabPanel, .bpgpbPanelBody, .bPlDropdownPopover)';
		const isHelper = selector => /^\.bPl(?:MT|MB|ML|MR|Gap)\d+$/.test(selector.trim());

		const scopeRule = rule => {
			const selectors = rule.selectors.map(s => s.trim());

			if (selectors.every(isHelper)) {
				rule.selectors = selectors.map(s => `${scope} ${s}`);
			}
		};

		compiler.hooks.thisCompilation.tap('ScopeSharedEditorCss', compilation => {
			compilation.hooks.processAssets.tap({ name: 'ScopeSharedEditorCss', stage: Compilation.PROCESS_ASSETS_STAGE_OPTIMIZE_SIZE + 2 }, assets => {
				['index.css', 'index-rtl.css'].filter(name => assets[name]).forEach(name => {
					const root = postcss.parse(assets[name].source().toString());
					root.walkRules(scopeRule);
					compilation.updateAsset(name, new sources.RawSource(root.toString()));
				});
			});
		});
	}
}

// Removes the selectors `isUnwanted` matches, and the rules and at-rules left empty.
const dropSelectors = (root, isUnwanted) => {
	root.walkRules(rule => {
		const kept = rule.selectors.filter(s => !isUnwanted(s));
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
};

/**
 * Drops the rules of the shared styles (bpl-tools, read-only here) that no markup in this plugin uses: unused spacing
 * helpers, list and date controls, loading and billing-cycle parts of the pricing pages, sale notices, the editing outline, the video pop-up, and the block icon color (this plugin's icon has no
 * `bPlBlockIcon` class, so the rule only reached other plugins' icons).
 */
class DropUnusedCss {
	apply(compiler) {
		const { Compilation, sources } = compiler.webpack;
		const postcss = require('postcss');
		const unused = [
			'onSale', 'bPlNowEditing', 'bPlVideoModal\\w*', 'bPlBlockIcon',
			// Editor. The spacing helpers in use are bPlMT5, bPlMT10, bPlMT20 and bPlMB5.
			'bPl(?:Gap|ML|MR)\\d+', 'bPlMT(?:0|3|15|30|35)', 'bPlMB(?:0|3|10|15|20|30|35)', 'flex[1-6]',
			'bPlColorPopover', 'components-datetime(?:__[\\w-]+)?',
			'bPlInspectorInfo', 'bPlAutoTab', 'bPlToolbar', 'helpTooltip', 'DayPickerNavigation_button__horizontalDefault', 'CalendarDay\\w*',
			'bplItemTitle', 'addItem', 'itemAction', 'duplicateItem', 'helpItem', 'mini', 'rateUs', 'bPlCustomPopover(?:Wrapper|Children)', 'bpgpb-notice--error',
			// Dashboard.
			'white', 'outline', 'size-(?:small|medium)', 'variant-(?:danger|secondary)',
			'bPlDashboard(?:Container|Buttons|DemosGallery|PricingLoading|FeatureCompareLoading)', 'fc(?:Spinner|CycleWrap|Cycle|Save)',
			'pricing(?:LoadingSpinner|CycleWrap|Cycle|Save|Suffix|LicenseSwitcher|LicenseBtn|MultiPlanFeatures|FeatureCheck|Empty)'
		];
		// Plyr plays only this site's own video files here: no audio, captions, YouTube, Vimeo or ads.
		const isUnusedPlayer = selector => !/:not\([^)]*\.plyr/.test(selector) && /\.plyr(?:--(?:audio|youtube|vimeo)|__(?:ads|cues|captions?|video-embed(?:__container)?))(?![\w-])/.test(selector);
		const isUnused = selector => isUnusedPlayer(selector) || new RegExp(`\\.(?:${unused.join('|')})(?![\\w-])`).test(selector);

		compiler.hooks.thisCompilation.tap('DropUnusedCss', compilation => {
			compilation.hooks.processAssets.tap({ name: 'DropUnusedCss', stage: Compilation.PROCESS_ASSETS_STAGE_OPTIMIZE_SIZE + 4 }, assets => {
				Object.keys(assets).filter(name => /^(?:index|admin-dashboard|view)(?:-rtl)?\.css$/.test(name)).forEach(name => {
					const root = postcss.parse(assets[name].source().toString());
					root.walkAtRules(/keyframes$/, at => {
						if (/^bPlVideo(?:FadeIn|Pop)$/.test(at.params)) {
							at.remove();
						}
					});
					dropSelectors(root, name.startsWith('view') ? isUnusedPlayer : isUnused);
					compilation.updateAsset(name, new sources.RawSource(root.toString()));
				});
			});
		});
	}
}

/**
 * Takes the Template Library's All / Free / Pro filter, "Get Access" and Pro badge styles out of `template-library.css`.
 *
 * The shared library (bpl-tools, read-only here) styles them for plugins that list Pro templates. This free
 * plugin lists only templates it can import and builds its library from `src/template-library/free/`
 * (copies without the filter, the access state and the pricing link), so those rules are dropped.
 */
class StripTemplateAccessCss {
	apply(compiler) {
		const { Compilation, sources } = compiler.webpack;
		const postcss = require('postcss');
		const isAccess = selector => /\.sidebarAccess\b|\.toPricing\b|\.is-pro\b|\.templateProBadge\b/.test(selector);

		compiler.hooks.thisCompilation.tap('StripTemplateAccessCss', compilation => {
			compilation.hooks.processAssets.tap({ name: 'StripTemplateAccessCss', stage: Compilation.PROCESS_ASSETS_STAGE_OPTIMIZE_SIZE + 3 }, assets => {
				['template-library.css', 'template-library-rtl.css'].filter(name => assets[name]).forEach(name => {
					const root = postcss.parse(assets[name].source().toString());
					dropSelectors(root, isAccess);
					compilation.updateAsset(name, new sources.RawSource(root.toString()));
				});
			});
		});
	}
}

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

/**
 * Keeps the gallery libraries' global CSS names (Swiper, Plyr, PeekBox) to this plugin.
 *
 * Swiper sets its variables on `:root`, where they would reach another Swiper on the page: here they are set on
 * the block. Keyframe names are global too, so each gets a `bpgpb-` prefix, with the `animation` that uses it.
 */
class ScopeLibraryCss {
	apply(compiler) {
		const { Compilation, sources } = compiler.webpack;
		const postcss = require('postcss');
		const isLibrary = /^(?:swiper|plyr|peekbox)-/;

		compiler.hooks.thisCompilation.tap('ScopeLibraryCss', compilation => {
			compilation.hooks.processAssets.tap({ name: 'ScopeLibraryCss', stage: Compilation.PROCESS_ASSETS_STAGE_OPTIMIZE_SIZE + 5 }, assets => {
				Object.keys(assets).filter(name => /^(?:view|index)(?:-rtl)?\.css$/.test(name)).forEach(name => {
					const root = postcss.parse(assets[name].source().toString());
					const names = new Set();

					root.walkAtRules(/keyframes$/, at => {
						if (isLibrary.test(at.params)) {
							names.add(at.params);
							at.params = `bpgpb-${at.params}`;
						}
					});
					root.walkDecls(/^(?:-webkit-)?animation(?:-name)?$/, decl => {
						decl.value = decl.value.replace(/(^|[\s,])([\w-]+)(?=[\s,]|$)/g, (all, before, word) => names.has(word) ? `${before}bpgpb-${word}` : all);
					});
					// PeekBox's window rule and Plyr's full-screen rule cover the whole page: only this plugin's own lightbox
					// element may match them. `:where()` keeps each rule's specificity as it was.
					root.walkRules(/\.peekbox|\.plyr--fullscreen-fallback/, rule => {
						rule.selectors = rule.selectors.map(selector => {
							if (/^\.plyr--fullscreen-fallback/.test(selector)) {
								return `:where(dialog.bpgpb-lightbox) ${selector}`;
							}
							if (/\.peekbox(?![\w-])/.test(selector) && !/:where\([^)]*\.peekbox/.test(selector)) {
								return selector.replace(/\.peekbox(?![\w-])/, '.peekbox:where(dialog.bpgpb-lightbox)');
							}
							return /^\.peekbox-/.test(selector) ? `:where(dialog.bpgpb-lightbox) ${selector}` : selector;
						});
					});
					// The players live in the lightbox and the sliders in the gallery: the rules of Plyr and Swiper reach no other
					// player or slider on the page. Rules nested in another rule already follow their parent.
					root.walkRules(/\.plyr|\.swiper/, rule => {
						if ('rule' === rule.parent.type || 'atrule' === rule.parent.type && /keyframes$/.test(rule.parent.name)) {
							return;
						}
						rule.selectors = rule.selectors.map(selector => {
							if (/:where\(|\.(?:wp-block-)?bpgpb/.test(selector)) {
								return selector;
							}
							if (/^(?:[a-z]+)?\.plyr/.test(selector)) {
								return `:where(dialog.bpgpb-lightbox) ${selector}`;
							}
							return /^\.swiper/.test(selector) ? `:where(.bpgpb-gallery-inner) ${selector}` : selector;
						});
					});
					root.walkRules(':root', rule => {
						if (rule.nodes.every(node => 'decl' === node.type && node.prop.startsWith('--swiper-'))) {
							rule.selector = '.wp-block-bpgpb-google-photos';
						}
					});
					compilation.updateAsset(name, new sources.RawSource(root.toString()));
				});
			});
		});
	}
}

module.exports = {
	...defaultConfig,
	entry: {
		...defaultConfig.entry(),
		sidebar: './src/sidebar.js',
		'admin-dashboard': './src/admin/dashboard.js',
		'template-library': './src/template-library/index.js',
	},
	resolve: {
		...defaultConfig.resolve,
		alias: {
			...defaultConfig.resolve?.alias,
			// One copy of each, at the version in this plugin's package-lock.json. bpl-tools has its
			// own copies, which would add a second one to the build.
			immer: path.resolve(__dirname, 'node_modules/immer'),
			'react-router-dom': path.resolve(__dirname, 'node_modules/react-router-dom')
		}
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
				// The device buttons of the typography control (bpl-tools) have English names only: these can be translated.
				test: /bpl-tools[\\/]Components[\\/]Deprecated[\\/]BDevice[\\/]BDevice\.js$/,
				loader: 'string-replace-loader',
				options: {
					multiple: [
						{ search: "import './BDevice.scss';", replace: "import { __ } from '@wordpress/i18n';\nimport './BDevice.scss';\nconst deviceName = name => 'desktop' === name ? __('Desktop', 'embed-google-photos') : 'tablet' === name ? __('Tablet', 'embed-google-photos') : __('Mobile', 'embed-google-photos');", strict: true },
						{ search: 'device[0].toUpperCase() + device.slice(1)', replace: 'deviceName(device)', strict: true },
						{ search: 'value[0].toUpperCase() + value.slice(1)', replace: 'deviceName(value)', strict: true }
					]
				}
			},
			{
				// The shared SVG cleaner (bpl-tools) is not used here: marked as free of side effects, the build leaves it out.
				test: /bpl-tools[\\/]utils[\\/]common\.js$/,
				loader: 'string-replace-loader',
				options: {
					search: 'export const svgSanitizer = new SVGSanitizer();',
					replace: 'export const svgSanitizer = /* @__PURE__ */ new SVGSanitizer();',
					strict: true
				}
			},
			{
				// The Template Library's "Only an administrator can connect" note: an info icon, not a padlock,
				// because nothing in this plugin is locked.
				test: /bpl-tools[\\/]TemplateLibrary[\\/]Components[\\/]Consent\.js$/,
				loader: 'string-replace-loader',
				options: {
					search: "<rect x='4' y='11' width='16' height='10' rx='2' /><path d='M8 11V7a4 4 0 0 1 8 0v4' />",
					replace: "<circle cx='12' cy='12' r='9' /><path d='M12 11v5M12 8h.01' />",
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
			}
		]
	},
	plugins: [
		...defaultConfig.plugins,
		new ESLintPlugin(),
		new StripGoogleFontsImport(),
		new ScopeSharedEditorCss(),
		new StripTemplateAccessCss(),
		new DropUnusedCss(),
		new ScopeLibraryCss(),
		new AssetPhpAbspathGuard()
	],
	optimization: {},
};
