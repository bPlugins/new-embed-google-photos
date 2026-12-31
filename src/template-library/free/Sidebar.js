/**
 * The Template Library's sidebar for this free plugin: search, categories and the connection line.
 *
 * A copy of bpl-tools v3.2.1 TemplateLibrary/Components/Sidebar.js (GPL-2.0-or-later) without the
 * All / Free / Pro filter: every template listed here can be imported. Used by free/Modal.js.
 */

import { useMemo, useRef } from 'react';
import { __, sprintf } from '@wordpress/i18n';
import { Spinner } from '@wordpress/components';

import SafeHTML from '../../../../bpl-tools/Components/SafeHTML/SafeHTML';
import { debounce } from '../../../../bpl-tools/utils/functions';
import { searchIcon } from '../../../../bpl-tools/utils/icons';

const Sidebar = ({
	main,
	mainLoading,
	mainError = '',
	retryMain,
	setTemplates,
	type,
	category,
	setCategory,
	counts,
	setPageNumber,
	setSearch,
	sidebarOpen,
	consent,
	onConsent,
	consentBusy
}) => {
	const lastSearch = useRef('');
	const handleSearch = useMemo(() => debounce((sq) => {
		// The same text again: nothing would load the emptied list.
		if (sq === lastSearch.current) return;
		lastSearch.current = sq;

		setSearch(sq);
		setPageNumber(1);
		setTemplates([]);
	}, 600), []);

	const handleInputChange = (e) => handleSearch(e.target.value);

	const { 'patterns-category': patternsCats = [], 'pages-category': pagesCats = [] } = main || {};
	const cats = 'pages' === type ? pagesCats : patternsCats;

	const ac = counts;
	const contentCats = cats || [];
	const taxTotal = contentCats.reduce((sum, cat) => sum + (cat.count ?? 0), 0);

	const allCount = ac ? ac.all : taxTotal;

	const catCount = (name) => {
		if (ac) {
			return ac.categories?.[name]?.total;
		}
		return (cats || []).find((c) => c.name === name)?.count;
	};

	const categories = [{ label: __('All', 'embed-google-photos'), name: 'all' }, ...contentCats];

	const pickCategory = (name) => {
		if (name === category) return; // already active — avoid clearing without a refetch

		setCategory(name);
		setPageNumber(1);
		setTemplates([]);
	};

	const renderCount = (count) => (Number.isFinite(count) && count > 0 ? <span className='catCount'>{count}</span> : null);

	return <aside className={`modalBodySidebar ${sidebarOpen ? 'isOpen' : ''}`}>
		<div className='sidebarSearch'>
			<div className='searchIconWrapper'>{searchIcon}</div>

			<input type='text' placeholder={__('Search templates…', 'embed-google-photos')} onChange={handleInputChange} />
		</div>

		<div className='sidebarHeading'>{__('Categories', 'embed-google-photos')}</div>

		{mainError && !mainLoading && <div className='sidebarCategoriesError' role='alert'>
			<p>{mainError}</p>
			{retryMain && <button type='button' onClick={retryMain}>{__('Try again', 'embed-google-photos')}</button>}
		</div>}

		<div className='sidebarCategories'>
			{mainLoading ? <div className='bPlPlaceCenter'>
				<Spinner className='bPlSpinner' />
			</div> :
				categories.map(({ name, label }, i) => {
					const count = renderCount(name === 'all' ? allCount : catCount(name));

					return count && <button
						key={i}
						className={name === category ? 'active' : ''}
						onClick={() => pickCategory(name)}
					>
						{/* Labels come from the template server: rendered as React elements, never as raw HTML */}
						<SafeHTML className='catLabel' html={label} />
						{count}
					</button>
				})}
		</div>

		{consent && <div className='sidebarService'>
			{sprintf(
				/* translators: %s: The template server's host name. */
				__('Templates load from %s.', 'embed-google-photos'),
				consent.host || 'templates.bplugins.com'
			)}

			{consent.canGrant && <button disabled={consentBusy} onClick={() => onConsent(false)}>{__('Disconnect', 'embed-google-photos')}</button>}
		</div>}
	</aside>
};
export default Sidebar;
