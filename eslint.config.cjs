// ESLint flat config (ESLint 10, from @wordpress/scripts 35): the rules the old .eslintrc.json had.
const js = require('@eslint/js');
const globals = require('globals');
const react = require('eslint-plugin-react');
const reactHooks = require('eslint-plugin-react-hooks');
const jsxA11y = require('eslint-plugin-jsx-a11y');

module.exports = [
	{ ignores: ['build/**', 'node_modules/**', 'vendor/**'] },
	js.configs.recommended,
	react.configs.flat.recommended,
	jsxA11y.flatConfigs.recommended,
	{
		files: ['**/*.{js,jsx}'],
		plugins: { 'react-hooks': reactHooks },
		languageOptions: {
			ecmaVersion: 'latest',
			sourceType: 'module',
			parserOptions: { ecmaFeatures: { jsx: true } },
			globals: {
				...globals.browser,
				...globals.node,
				wp: 'readonly',
				React: 'readonly',
				ReactDOM: 'readonly',
				jQuery: 'readonly'
			}
		},
		// The React that @wordpress/scripts installs. Written out because eslint-plugin-react's
		// "detect" calls an API that ESLint 10 removed.
		settings: { react: { version: require('react/package.json').version } },
		rules: {
			'react/react-in-jsx-scope': 'off',
			'react/prop-types': 'off',
			'react-hooks/rules-of-hooks': 'error',
			'react-hooks/exhaustive-deps': 'warn',
			'no-unused-vars': 'warn',
			'no-unsafe-optional-chaining': 'warn',
			'jsx-a11y/click-events-have-key-events': 'warn',
			'jsx-a11y/no-static-element-interactions': 'warn',
			'jsx-a11y/alt-text': 'warn'
		}
	}
];
