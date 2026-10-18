/**
 * A panel whose whole contents are Premium — badge in the title, upsell card inside (as in b-slider).
 *
 * @props title (required): (String) panel title, the same as in the Pro plugin
 * @props proTitle (optional): (String) heading inside the card; defaults to `Premium <title>`
 * @props features (required): (Array) names from `PRO_FEATURES`
 * @props initialOpen (optional): false (Boolean)
 * @props demoUrl (optional): where the card's title links; defaults to the demos page
 */

import { __, sprintf } from '@wordpress/i18n';
import { PanelBody } from '@wordpress/components';

import { PremiumBadge, PremiumPanel } from '../../../../bpl-tools/ProControls';
import { pricingUrl, DEMO_URL } from '../../utils/functions';
import { proFeatureSentence } from '../../utils/pro-features';

const ProPanel = ({ title, proTitle, features = [], initialOpen = false, demoUrl = DEMO_URL }) => {
	return <PanelBody className='bPlPanelBody' title={<> {title}<PremiumBadge /></>} initialOpen={initialOpen}>
		<PremiumPanel
			/* translators: %s: panel title */
			title={proTitle || sprintf(__('Premium %s', 'embed-google-photos'), title)}
			description={proFeatureSentence(features)}
			pricingUrl={pricingUrl()}
			demoUrl={demoUrl}
		/>
	</PanelBody>;
};

export default ProPanel;
