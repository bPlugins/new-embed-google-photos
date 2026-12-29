/**
 * The Template Library modal's container at the end of the page.
 *
 * A copy of bpl-tools v3.1.2 TemplateLibrary/Components/Portal.js (GPL-2.0-or-later) with this plugin's own ID:
 * with the shared one, two bPlugins libraries on a page would use each other's container and colors.
 */

import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';

const Portal = ({ children, show }) => {
	const [container, setContainer] = useState(null);

	useEffect(() => {
		if (!show) {
			// Clean up when modal closes
			const el = document.getElementById('bpgpb-template-library-portal');
			if (el && document.body.contains(el)) {
				document.body.removeChild(el);
			}
			setContainer(null);
			return;
		}

		// Create container only once when show is true
		let el = document.getElementById('bpgpb-template-library-portal');
		if (!el) {
			el = document.createElement('div');
			el.id = 'bpgpb-template-library-portal';
			document.body.appendChild(el);
		}
		setContainer(el);

		// Cleanup function
		return () => {
			// Don't remove on unmount if still showing
			if (!show) return;
		};
	}, [show]);

	if (!container) {
		return null;
	}

	return createPortal(children, container);
};
export default Portal;
