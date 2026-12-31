import { __ } from '@wordpress/i18n';

// The lightbox (PeekBox) and the video player (Plyr) have English texts of their own; these replace the ones this
// plugin shows. "{current}", "{total}" and "{n}" are filled in by PeekBox, "{currentTime}" and "{duration}" by Plyr.
export const lightboxTexts = () => ({
	dialog: __('Gallery', 'embed-google-photos'),
	hint: __('Use the arrow keys to move between items. Press Escape to close.', 'embed-google-photos'),
	/* translators: Keep {current} and {total} as they are: the numbers go there. */
	position: __('Item {current} of {total}', 'embed-google-photos'),
	close: __('Close', 'embed-google-photos'),
	prev: __('Previous', 'embed-google-photos'),
	next: __('Next', 'embed-google-photos'),
	zoomIn: __('Zoom in', 'embed-google-photos'),
	zoomOut: __('Zoom out', 'embed-google-photos'),
	fullscreen: __('Full screen', 'embed-google-photos'),
	exitFullscreen: __('Exit full screen', 'embed-google-photos'),
	download: __('Download', 'embed-google-photos'),
	play: __('Play slideshow', 'embed-google-photos'),
	pause: __('Pause slideshow', 'embed-google-photos'),
	thumbnails: __('Thumbnails', 'embed-google-photos'),
	/* translators: Keep {n} as it is: the number goes there. */
	goTo: __('Show item {n}', 'embed-google-photos'),
	loading: __('Loading', 'embed-google-photos'),
	video: __('Video', 'embed-google-photos'),
	imageError: __('This image could not be loaded.', 'embed-google-photos'),
	contentError: __('This item could not be shown.', 'embed-google-photos'),
});

export const playerTexts = () => ({
	play: __('Play', 'embed-google-photos'),
	pause: __('Pause', 'embed-google-photos'),
	seek: __('Seek', 'embed-google-photos'),
	/* translators: Keep {currentTime} and {duration} as they are: the times go there. */
	seekLabel: __('{currentTime} of {duration}', 'embed-google-photos'),
	played: __('Played', 'embed-google-photos'),
	buffered: __('Buffered', 'embed-google-photos'),
	currentTime: __('Current time', 'embed-google-photos'),
	duration: __('Duration', 'embed-google-photos'),
	volume: __('Volume', 'embed-google-photos'),
	mute: __('Mute', 'embed-google-photos'),
	unmute: __('Unmute', 'embed-google-photos'),
	enterFullscreen: __('Full screen', 'embed-google-photos'),
	exitFullscreen: __('Exit full screen', 'embed-google-photos'),
});
