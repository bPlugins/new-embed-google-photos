/**
 * Every panel the free build shows as Premium, with the features it would add, named once.
 *
 * A panel lists its feature names and `ProPanel` composes the sentence from them, so a feature
 * moving between free and Premium is one edit here.
 */

import { __, _n, sprintf } from '@wordpress/i18n';

export const PRO_FEATURES = {
	/* General tab */
	photoLinks: [
		__('A custom link for each photo, opened instead of the lightbox', 'embed-google-photos'),
		__('Open links in a new tab', 'embed-google-photos'),
	],
	albumSync: [
		__('Background auto-sync every 15 minutes, hour or day', 'embed-google-photos'),
		__('Live Event Mode (new photos appear without a page reload)', 'embed-google-photos'),
		__('Multiple albums with frontend tabs', 'embed-google-photos'),
	],
	watermark: [
		__('Your logo stamped on every photo', 'embed-google-photos'),
		__('Watermark position, size, opacity and offset', 'embed-google-photos'),
	],
	proofing: [
		__('Visitors heart and pick photos', 'embed-google-photos'),
		__('A note on each picked photo', 'embed-google-photos'),
		__('Picks emailed to you and kept in the dashboard', 'embed-google-photos'),
	],
	import: [
		__('Convert photos to WebP on import', 'embed-google-photos'),
		__('Convert existing photos to WebP', 'embed-google-photos'),
	],

	/* Style tab */
	designPresets: [
		__('One-click Design Presets', 'embed-google-photos'),
		__('Save and reuse your own presets', 'embed-google-photos'),
	],
	protection: [
		__('Disable right-click & download', 'embed-google-photos'),
		__('Gallery password with a custom lock screen', 'embed-google-photos'),
		__('Show from / hide after a date', 'embed-google-photos'),
	],
};

/** "A, B and C are available in the Premium version." from feature names (nested arrays flattened, duplicates dropped). */
export const proFeatureSentence = (features = []) => {
	const list = [...new Set(features.flat().filter(Boolean))];

	if (!list.length) {
		return '';
	}

	return sprintf(
		/* translators: %s: comma-separated feature names */
		_n(
			'%s is available in the Premium version.',
			'%s are available in the Premium version.',
			list.length,
			'embed-google-photos'
		),
		list.join(', ')
	);
};
