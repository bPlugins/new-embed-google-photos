import { __, sprintf } from '@wordpress/i18n';
import { useState } from 'react';

import '../../../../bpl-tools/Admin/Pricing/style.scss';

import { pricing, proOnlyFeatures, moneyBackDays, checkoutUrl, formatPrice, planLabels, checkIcon, chevronIcon, shieldIcon, refreshIcon, chatIcon, lockIcon } from '../utils/plans';

// The Pricing page, drawn from the data bundled with the plugin (no remote request).
const Pricing = () => {
	const [openFaq, setOpenFaq] = useState(0);

	const faqs = [
		{ q: __('Can I upgrade my plan later?', 'embed-google-photos'), a: __('Yes - you can upgrade any time from your account. We prorate the difference automatically.', 'embed-google-photos') },
		{ q: __('Will I receive updates if I purchase a lifetime license?', 'embed-google-photos'), a: __('Yes, a lifetime license holds lifetime updates and never expires, ensuring you always have access to the latest features and bug fixes without recurring fees.', 'embed-google-photos') },
		{
			q: __('Do you offer refunds?', 'embed-google-photos'),
			/* translators: %d: Number of days. */
			a: sprintf(__('Absolutely. Every plan is backed by a %d days no-questions-asked money-back guarantee.', 'embed-google-photos'), moneyBackDays)
		}
	];

	const trust = [
		/* translators: %d: Number of days. */
		{ icon: shieldIcon, title: sprintf(__('%d days money back', 'embed-google-photos'), moneyBackDays), text: __('Risk-free purchase', 'embed-google-photos') },
		{ icon: refreshIcon, title: __('Lifetime updates', 'embed-google-photos'), text: __('On every plan', 'embed-google-photos') },
		{ icon: chatIcon, title: __('Priority support', 'embed-google-photos'), text: __('Get help when you need it', 'embed-google-photos') },
		{ icon: lockIcon, title: __('Secure checkout', 'embed-google-photos'), text: __('Powered by Freemius', 'embed-google-photos') }
	];

	return <div className='bPlDashboardPricing'>
		<header className='pricingHero'>
			<span className='pricingEyebrow'>{__('Pricing', 'embed-google-photos')}</span>
			<h1>{__('Pick the plan that fits your project', 'embed-google-photos')}</h1>
			<p>{__('Same powerful features on every plan — just choose how many sites you need. Upgrade or downgrade any time.', 'embed-google-photos')}</p>
		</header>

		<div className='pricingPlans'>
			{pricing.map(({ licenses, price, featured }) => {
				const { title, audience } = planLabels(licenses);

				return <div key={licenses || 'unlimited'} className={`pricingPlan ${featured ? 'isFeatured' : ''}`}>
					{featured && <div className='pricingBadge'>{__('Most Popular', 'embed-google-photos')}</div>}
					<div className='pricingPlanHead'>
						<h3>{title}</h3>
						<p>{audience}</p>
					</div>
					<div className='pricingPriceWrap'>
						<div className='pricingPrice'>
							<span className='pricingCurrency'>$</span>
							<span className='pricingAmount'>{formatPrice(price)}</span>
						</div>
						<p className='pricingEquiv'>{licenses
							? sprintf(
								/* translators: %s: Price per site. */
								__('≈ $%s per site', 'embed-google-photos'),
								formatPrice(price / licenses)
							)
							: __('Use on every site you build.', 'embed-google-photos')}</p>
						<p className='pricingEquiv'>{__('One-time payment, pay once forever.', 'embed-google-photos')}</p>
					</div>
					<a href={checkoutUrl(licenses)} target='_blank' rel='noopener noreferrer' className='bPlButton variant-primary pricingCta'>{__('Buy Now ➜', 'embed-google-photos')}</a>
				</div>;
			})}
		</div>

		<section className='pricingIncluded'>
			<header className='pricingIncludedHead'>
				<span className='pricingIncludedTag'>{__('Same on every plan', 'embed-google-photos')}</span>
				<h2>{__('Everything you get, on every license', 'embed-google-photos')}</h2>
				<p>{__('Every feature is available on every license tier. The only difference is how many sites you can activate the plugin on.', 'embed-google-photos')}</p>
			</header>
			<ul className='pricingIncludedGrid'>
				{proOnlyFeatures.map(title => <li key={title}>
					<span className='pricingIncludedCheck'>{checkIcon}</span>
					<span>{title}</span>
				</li>)}
			</ul>
		</section>

		<section className='pricingTrust'>
			{trust.map(({ icon, title, text }) => <div key={title} className='pricingTrustItem'>
				<span className='pricingTrustIcon'>{icon}</span>
				<div>
					<strong>{title}</strong>
					<span>{text}</span>
				</div>
			</div>)}
		</section>

		<section className='pricingFaq'>
			<h2>{__('Frequently asked questions', 'embed-google-photos')}</h2>
			<div className='pricingFaqList'>
				{faqs.map(({ q, a }, i) => <div key={q} className={`pricingFaqItem ${openFaq === i ? 'isOpen' : ''}`}>
					<button type='button' className='pricingFaqQ' aria-expanded={openFaq === i} onClick={() => setOpenFaq(openFaq === i ? -1 : i)}>
						<span>{q}</span>
						{chevronIcon}
					</button>
					{openFaq === i && <div className='pricingFaqA'>{a}</div>}
				</div>)}
			</div>
		</section>
	</div>;
};

export default Pricing;
