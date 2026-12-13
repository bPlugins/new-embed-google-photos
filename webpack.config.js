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
