// Nested settings that are text. Hand-written markup or an imported file may hold a number or an object there, which
// would stop the shared CSS helpers and controls.
const TEXT_KEYS = ['side', 'radius', 'fontFamily', 'fontCategory', 'fontVariant'];

/**
 * The attributes with these settings as text; one that cannot be text is left out, so its default is used.
 *
 * @param {Object} attributes Block attributes.
 */
export const withTextSettings = (attributes) => Object.fromEntries(
	Object.entries(attributes).map(([key, value]) => {
		if (!value || 'object' !== typeof value || Array.isArray(value) || !TEXT_KEYS.some((part) => part in value)) {
			return [key, value];
		}
		const parts = Object.entries(value)
			.filter(([part, val]) => !TEXT_KEYS.includes(part) || ['string', 'number'].includes(typeof val))
			.map(([part, val]) => [part, TEXT_KEYS.includes(part) ? String(val) : val]);
		return [key, Object.fromEntries(parts)];
	})
);
