const HEX = /^#(?:[0-9a-f]{3,4}|[0-9a-f]{6}|[0-9a-f]{8})$/i;
const NAME = /^[a-z]+$/i;
// Only what colors and gradients are written with: no quotes, colons, semicolons or backslashes.
const CHARS = /^[\w\s.,%/#()+*-]+$/;
const FUNCTIONS = /^(?:rgba?|hsla?|hwb|lab|lch|oklab|oklch|color|color-mix|light-dark|calc|var|(?:repeating-)?(?:linear|radial|conic)-gradient)$/i;
// Any custom property: themes such as Astra, Kadence and Blocksy put their own names in the editor palette.
const ANY_VAR = /^var\(\s*--[\w-]+\s*[,)]/i;

const isBalanced = (value) => {
	let depth = 0;
	for (const char of value) {
		depth += '(' === char ? 1 : (')' === char ? -1 : 0);
		if (depth < 0) {
			return false;
		}
	}
	return 0 === depth;
};

/**
 * Whether a saved value is a color (or a gradient of colors). Block attributes are untrusted, and `url()` or
 * `image-set()` in a background would load a file from any site on every visit.
 *
 * @param {*} value The saved value.
 */
export const isColor = (value) => {
	if ('string' !== typeof value) {
		return false;
	}

	const color = value.trim();
	if (HEX.test(color) || NAME.test(color)) {
		return true;
	}
	// An open comment would swallow the rest of the gallery's CSS.
	if (!CHARS.test(color) || /\/\*|\*\//.test(color) || !isBalanced(color)) {
		return false;
	}

	const names = [...color.matchAll(/([\w-]*)\s*\(/g)];
	return names.length > 0 && 0 === names[0].index && names.every(({ 1: name, index }) =>
		FUNCTIONS.test(name) && ('var' !== name.toLowerCase() || ANY_VAR.test(color.slice(index))));
};

// An empty value stays empty (the stylesheet decides); anything that is not a color becomes the default.
export const safeColor = (value, fallback = '') => {
	if (undefined === value || null === value || '' === value) {
		return value;
	}
	return isColor(value) ? value : fallback;
};

// The color settings and their defaults in block.json.
const COLORS = {
	sortBorderColor: '#e0e0e0',
	captionColor: '',
	searchBgColor: '',
	searchTextColor: '',
	searchIconColor: '',
	searchBorderColor: '',
};
const COLOR_GROUPS = {
	sortColors: { color: '#3c4043', bg: '#ffffff', gradient: '' },
	countColors: { color: '#3c4043', bg: '#f1f3f4', gradient: '' },
	loadMoreBtnColors: { color: '#fff', bg: '#2f5aae', gradient: '' },
	hover: { overlayColor: 'rgba(0,0,0,0.4)' },
	imgBorder: { color: '#0575e6' },
	loadMoreBtnBorder: { color: '#0575e6' },
};

/**
 * The attributes with every color checked, for the generated CSS and for the color controls, which show the
 * value as a background. The saved attributes are not changed.
 *
 * @param {Object} attributes Block attributes.
 */
export const withSafeColors = (attributes) => {
	const safe = { ...attributes };

	Object.entries(COLORS).forEach(([key, fallback]) => {
		if (key in safe) {
			safe[key] = safeColor(safe[key], fallback);
		}
	});

	Object.entries(COLOR_GROUPS).forEach(([key, defaults]) => {
		if (safe[key] && 'object' === typeof safe[key]) {
			safe[key] = { ...safe[key] };
			Object.entries(defaults).forEach(([part, fallback]) => {
				if (part in safe[key]) {
					safe[key][part] = safeColor(safe[key][part], fallback);
				}
			});
		}
	});

	return safe;
};
