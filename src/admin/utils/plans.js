import { __, sprintf } from '@wordpress/i18n';

import data from '../data.json';

// Prices and features come from ../data.json, which is bundled with the plugin: these pages send no request.
export const { moneyBackDays, pricing } = data;

export const freeFeatures = data.features.filter(f => f.free).map(f => f.title);
export const proOnlyFeatures = data.features.filter(f => !f.free).map(f => f.title);

// A plain link to the checkout page; it opens only when the user clicks it.
export const checkoutUrl = (licenses = 1, cycle = 'lifetime') => `https://checkout.freemius.com/product/${data.productId}/plan/${data.planId}/?billing_cycle=${cycle}&licenses=${licenses || 'unlimited'}`;

export const lowestPrice = Math.min(...pricing.map(p => p.lifetime));

export const formatPrice = n => Number.isInteger(n) ? String(n) : n.toFixed(2);

export const planTitle = licenses => {
	if (!licenses) {
		return __('Unlimited sites', 'embed-google-photos');
	}
	return 1 === licenses
		? __('Single site', 'embed-google-photos')
		/* translators: %d: Number of sites. */
		: sprintf(__('%d sites', 'embed-google-photos'), licenses);
};

export const checkIcon = <svg viewBox='0 0 24 24' fill='none' stroke='currentColor' strokeWidth='2.5' strokeLinecap='round' strokeLinejoin='round'><polyline points='20 6 9 17 4 12' /></svg>;
export const crossIcon = <svg viewBox='0 0 24 24' fill='none' stroke='currentColor' strokeWidth='2' strokeLinecap='round' strokeLinejoin='round'><line x1='18' y1='6' x2='6' y2='18' /><line x1='6' y1='6' x2='18' y2='18' /></svg>;
export const searchIcon = <svg viewBox='0 0 24 24' fill='none' stroke='currentColor' strokeWidth='2' strokeLinecap='round' strokeLinejoin='round'><circle cx='11' cy='11' r='7' /><line x1='21' y1='21' x2='16.65' y2='16.65' /></svg>;
export const chevronIcon = <svg viewBox='0 0 24 24' fill='none' stroke='currentColor' strokeWidth='2' strokeLinecap='round' strokeLinejoin='round'><polyline points='6 9 12 15 18 9' /></svg>;
export const shieldIcon = <svg viewBox='0 0 24 24' fill='none' stroke='currentColor' strokeWidth='2' strokeLinecap='round' strokeLinejoin='round'><path d='M12 2L4 6v6c0 5 3.5 9.6 8 10 4.5-.4 8-5 8-10V6l-8-4z' /><polyline points='9 12 11 14 15 10' /></svg>;
