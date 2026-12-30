import { createRoot } from '@wordpress/element';

import Gallery from './Components/Frontend/Gallery';
import Style from './Components/Common/Style';
import './style.scss';

// Each block wrapper carries its attributes as JSON. We rehydrate the same
// Gallery component used in the editor so every setting renders identically.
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

		createRoot(block).render(
			<>
				<Style attributes={attributes} cId={attributes.cId} />
				<Gallery attributes={attributes} cId={attributes.cId} />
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
