import { createRoot } from '@wordpress/element';

import Gallery from './Components/Frontend/Gallery';
import Style from './Components/Common/Style';
import './style.scss';

// Each block wrapper carries its attributes as JSON. We rehydrate the same
// Gallery component used in the editor so every setting renders identically.
const usedIds = new Set();
const start = () => {
	const blocks = document.querySelectorAll('.wp-block-bpgpb-google-photos');

	blocks.forEach((block) => {
		if (!block.dataset.attributes) {
			return;
		}

		let attributes;
		try {
			attributes = JSON.parse(block.dataset.attributes);
		} catch (e) {
			return;
		}
		// Hand-written markup may hold "null", a number or a text: that wrapper is no gallery, the next one may be.
		if (!attributes || 'object' !== typeof attributes || Array.isArray(attributes)) {
			return;
		}

		// The same for a single setting: without a value, its default is used.
		Object.keys(attributes).forEach((key) => {
			if (null === attributes[key]) {
				delete attributes[key];
			}
		});

		// Two galleries with one ID (the same template or shortcode twice) would share their styles and photo links: the
		// second one gets its own. The first keeps the saved ID, and with it its links and any custom CSS.
		if (!['string', 'number'].includes(typeof attributes.cId)) {
			attributes.cId = '';
		}
		let cId = String(attributes.cId);
		for (let n = 2; cId && usedIds.has(cId); n++) {
			cId = `${attributes.cId}-${n}`;
		}
		if (cId !== String(attributes.cId)) {
			block.id = `bpgpbGooglePhotos-${cId}`;
		}
		usedIds.add(cId);

		createRoot(block).render(
			<>
				<Style attributes={attributes} cId={cId} />
				<Gallery attributes={attributes} cId={cId} />
			</>
		);

		block.removeAttribute('data-attributes');
	});
};

// An optimizer may load this script after the page is ready; the event does not come again then.
if ('loading' === document.readyState) {
	document.addEventListener('DOMContentLoaded', start);
} else {
	start();
}
