import { __ } from '@wordpress/i18n';

// The rows of the comparison table. They live here and not in data.json, so that they can be translated.
export const freeFeatures = [
	__('Import photos and videos from Google Photos', 'embed-google-photos'),
	__('Imported media saved to the Media Library', 'embed-google-photos'),
	__('Embed Shared Album URL Without Full OAuth', 'embed-google-photos'),
	__('Add a Complete Shared Album in One Sync', 'embed-google-photos'),
	__('Self-hosted OAuth, your keys stay private', 'embed-google-photos'),
	__('Authorization form with live validation UI', 'embed-google-photos'),
	__('Filter media by All, Photos, or Videos type', 'embed-google-photos'),
	__('Responsive Grid layout for any screen size', 'embed-google-photos'),
	__('Masonry layout with Pinterest-style columns', 'embed-google-photos'),
	__('Carousel with autoplay, loop, arrows & dots', 'embed-google-photos'),
	__('Set columns for desktop, tablet & mobile', 'embed-google-photos'),
	__('Adjustable column and row spacing (gaps)', 'embed-google-photos'),
	__('Image aspect ratio: 16:9, 1:1, 4:3, more', 'embed-google-photos'),
	__('Image border: width, style, color, radius', 'embed-google-photos'),
	__('Show captions from the image title or date', 'embed-google-photos'),
	__('Captions below image or overlay on hover', 'embed-google-photos'),
	__('Caption typography, color & size controls', 'embed-google-photos'),
	__('Hover effects: zoom, overlay & caption slide', 'embed-google-photos'),
	__('Lightbox popup with photo & video playback', 'embed-google-photos'),
	__('Lightbox: caption, thumbnails, slideshow', 'embed-google-photos'),
	__('Video: controls, autoplay, mute, loop, fit', 'embed-google-photos'),
	__('Paginate: Show All, Load More or numbers', 'embed-google-photos'),
	__('Configure how many items show per page load', 'embed-google-photos'),
	__('Customize the Load More button label text', 'embed-google-photos'),
	__('Style Load More button: color, font, border', 'embed-google-photos'),
	__('Lazy-load images with a blur-up placeholder', 'embed-google-photos'),
	__('Responsive srcset for faster image loads', 'embed-google-photos'),
	__('Schema.org image markup for Google image SEO', 'embed-google-photos'),
	__('Per-image alt text for SEO & accessibility', 'embed-google-photos'),
	__('Drag to reorder selected photos in editor', 'embed-google-photos'),
	__('Shortcode support: [google_photos id=..]', 'embed-google-photos'),
	__('Polished empty and not-connected UI states', 'embed-google-photos'),
	__('Modern React admin dashboard, demos & help', 'embed-google-photos'),
	__('Works with any theme, wide & full width align', 'embed-google-photos')
];

export const proOnlyFeatures = [
	__('Justified/Mosaic Layout', 'embed-google-photos'),
	__('Frontend Filtering by Media Type & Tags', 'embed-google-photos'),
	__('EXIF Display in the Lightbox', 'embed-google-photos'),
	__('Per-Image Custom Link & Advanced Hover Style', 'embed-google-photos'),
	__('Image Shadow, Advanced Radius & Gradients', 'embed-google-photos'),
	__('Album Auto-Sync: Photos Appear via Cron', 'embed-google-photos'),
	__('Disable Right-Click & Download Protection', 'embed-google-photos'),
	__('Automatic Watermark Overlay on All Images', 'embed-google-photos'),
	__('Auto WebP Conversion During Photo Import', 'embed-google-photos')
];
