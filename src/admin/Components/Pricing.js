import { __, sprintf } from '@wordpress/i18n';
import { createInterpolateElement } from '@wordpress/element';
import { useState } from 'react';
import { Link } from 'react-router-dom';

import { pricing, proOnlyFeatures, moneyBackDays, checkoutUrl, planTitle, checkIcon, chevronIcon, shieldIcon } from '../utils/plans';

// "$47.88" with the cents drawn smaller, and none for a whole price.
const Price = ({ amount }) => {
	const [whole, cents] = (Number.isInteger(amount) ? String(amount) : amount.toFixed(2)).split('.');

	return <span className='bpgpb-pricing__amount'>${Number(whole).toLocaleString('en-US')}{cents && <small>.{cents}</small>}</span>;
};

const SiteLink = ({ href, children }) => <a href={href} target='_blank' rel='noopener noreferrer'>{children}</a>;

// The Pricing page, drawn from the data bundled with the plugin (no remote request).
const Pricing = () => {
	const [cycle, setCycle] = useState('annual');
	const [openFaq, setOpenFaq] = useState(0);

	const cycles = [
		{ name: 'monthly', label: __('Monthly', 'embed-google-photos'), suffix: __('/month', 'embed-google-photos') },
		{ name: 'annual', label: __('Yearly', 'embed-google-photos'), suffix: __('/year', 'embed-google-photos') },
		{ name: 'lifetime', label: __('Lifetime', 'embed-google-photos'), suffix: __('one-time', 'embed-google-photos') }
	];
	const { suffix } = cycles.find(c => c.name === cycle);

	const faqs = [
		{ q: __('Do you offer a free trial?', 'embed-google-photos'), a: __('Yes! We offer a 7-day free trial so you can test all premium features before purchasing.', 'embed-google-photos') },
		{ q: __('What happens when my license expires?', 'embed-google-photos'), a: __('The features of the Pro plugin stop working, and you no longer receive its updates. This free plugin keeps working. A lifetime license does not expire.', 'embed-google-photos') },
		{ q: __('Can I change my domain?', 'embed-google-photos'), a: __('Yes, you can change the licensed domain at any time if you move your website.', 'embed-google-photos') },
		{
			q: __('How can I get support?', 'embed-google-photos'),
			a: createInterpolateElement(__('Open a ticket in our <a>Support Portal</a>.', 'embed-google-photos'), {
				a: <SiteLink href='https://bplugins.com/support/' />
			})
		}
	];

	return <div className='bpgpb-pricing'>
		<header className='bpgpb-pricing__hero'>
			<span className='bpgpb-pricing__eyebrow'>{__('Pricing', 'embed-google-photos')}</span>
			<h1>{__('Get Advanced Features with the Pro Plugin', 'embed-google-photos')}</h1>
		</header>

		<div className='bpgpb-pricing__cycles' role='group' aria-label={__('Billing cycle', 'embed-google-photos')}>
			{cycles.map(({ name, label }) => <button key={name} type='button' aria-pressed={name === cycle} onClick={() => setCycle(name)}>{label}</button>)}
		</div>

		<div className='bpgpb-pricing__plans'>
			{pricing.map(({ licenses, featured, ...prices }) => <div key={licenses || 'unlimited'} className={`bpgpb-pricing__plan ${featured ? 'is-featured' : ''}`}>
				{featured && <span className='bpgpb-pricing__badge'>{__('Best value', 'embed-google-photos')}</span>}
				<h2>{planTitle(licenses)}</h2>
				<p className='bpgpb-pricing__price'><Price amount={prices[cycle]} /> <span>{suffix}</span></p>
				<a href={checkoutUrl(licenses, cycle)} target='_blank' rel='noopener noreferrer' className='bpgpb-pricing__buy'>{__('Buy Now', 'embed-google-photos')}</a>
				<ul>
					<li className='is-strong'>{checkIcon}<span>{__('Everything in Free', 'embed-google-photos')}</span></li>
					{proOnlyFeatures.map(title => <li key={title}>{checkIcon}<span>{title}</span></li>)}
				</ul>
			</div>)}
		</div>

		<p className='bpgpb-pricing__note'>{sprintf(
			/* translators: %d: Number of days. */
			__('%d-day money-back guarantee · unlimited updates while active', 'embed-google-photos'),
			moneyBackDays
		)} · <Link to='/feature-comparison'>{__('Compare Free and Pro', 'embed-google-photos')}</Link></p>

		<section className='bpgpb-pricing__guarantee'>
			<div className='bpgpb-pricing__seal'>
				{shieldIcon}
				<strong>{__('100% Risk-Free', 'embed-google-photos')}</strong>
			</div>
			<div className='bpgpb-pricing__terms'>
				<h2>{sprintf(
					/* translators: %d: Number of days. */
					__('%d-Day Satisfaction Guarantee', 'embed-google-photos'),
					moneyBackDays
				)}</h2>
				<p>{createInterpolateElement(sprintf(
					/* translators: %d: Number of days. */
					__('Ask within %d days for a full refund if the plugin is missing a feature you needed, did not work as expected, or left you with a problem you could not resolve – including issues caused by third-party software. <a>Read our Refund Policy</a>.', 'embed-google-photos'),
					moneyBackDays
				), { a: <SiteLink href='https://bplugins.com/refund-policy/' /> })}</p>
				<ul>
					<li>{checkIcon}{__('Full refund', 'embed-google-photos')}</li>
					<li>{checkIcon}{sprintf(
						/* translators: %d: Number of days. */
						__('%d days to decide', 'embed-google-photos'),
						moneyBackDays
					)}</li>
				</ul>
			</div>
		</section>

		<section className='bpgpb-pricing__faq'>
			<h2>{__('Frequently Asked Questions', 'embed-google-photos')}</h2>
			{faqs.map(({ q, a }, i) => <div key={q} className='bpgpb-pricing__question'>
				<button type='button' aria-expanded={openFaq === i} onClick={() => setOpenFaq(openFaq === i ? -1 : i)}>
					<span>{q}</span>
					{chevronIcon}
				</button>
				{openFaq === i && <p>{a}</p>}
			</div>)}
		</section>
	</div>;
};

export default Pricing;
