import { __ } from '@wordpress/i18n';
import { useState, useRef, useLayoutEffect } from '@wordpress/element';

// This plugin's free-only copy of the bpl-tools library (see free/TemplateLibrary.js).
import BPLTemplateLibrary from './free/TemplateLibrary';

import { blockIcon } from '../utils/icons';

// Endpoints live in includes/templates.php (proxy to templates.bplugins.com); window.bpgpbTemplateLibrary comes from enqueueTemplateLibrary().

// Placeholder button: the shared component fetches on mount, so nothing is requested until it's clicked.
const TemplateLibrary = () => {
	const [opened, setOpened] = useState(false);

	if (!opened) {
		return <button className='bPlTemplatesButton' onClick={() => setOpened(true)}>
			{blockIcon}
			{__('Gallery Templates', 'embed-google-photos')}
		</button>;
	}

	return <Library />;
};

// The shared modal starts closed and takes no "open" prop, so press its button once on mount.
const Library = () => {
	const { nonce = '', consent = {} } = window.bpgpbTemplateLibrary || {};
	const ref = useRef();

	useLayoutEffect(() => {
		ref.current?.querySelector('.bPlTemplatesButton')?.click();
	}, []);

	return <div ref={ref} style={{ display: 'contents' }}><BPLTemplateLibrary
		prefix='bpgpb'
		logo={blockIcon}
		buttonLabel={__('Gallery Templates', 'embed-google-photos')}
		modalTitle={__('Gallery Templates', 'embed-google-photos')}

		// A template is always one gallery block, so one tab.
		types={['patterns']}
		perPage={9}

		ajaxActionMain='bpgpb_templates_main'
		ajaxActionTemplates='bpgpb_templates'
		ajaxActionImport='bpgpb_template_import'
		ajaxActionCounts='bpgpb_template_counts'

		nonce={nonce}

		// Connect screen: nothing is requested from the template server until an administrator connects.
		consent={{
			granted: !!consent.granted,
			canGrant: !!consent.canGrant,
			ajaxAction: 'bpgpb_template_consent',
			host: 'templates.bplugins.com',
			// Imports and favorites are never reported, so the Connect screen does not list them.
			tracking: false,
			termsUrl: 'https://bplugins.com/terms-of-service/',
			privacyUrl: 'https://bplugins.com/privacy-policy/'
		}}
	/></div>;
};

export default TemplateLibrary;
