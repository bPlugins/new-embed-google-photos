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
			}
		]
	},
	plugins: [
		...plugins,
		new ESLintPlugin(),
		new StripGoogleFontsImport(),
		new ScopeSharedEditorCss(),
		new AssetPhpAbspathGuard()
	],
	optimization: {},
};
