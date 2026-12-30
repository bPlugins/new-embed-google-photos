/**
 * The Template Library for this free plugin: button, modal state, favorites and the Connect step.
 *
 * A copy of bpl-tools v3.2.1 TemplateLibrary/index.js (GPL-2.0-or-later) without the Free / Pro access
 * state, its counts and the pricing link: the server sends only templates that work in this plugin
 * (includes/templates.php), so every listed template can be imported. Hooks and the styles
 * still come from bpl-tools, unchanged.
 */

import { useState, useEffect, useMemo } from 'react';
import { __ } from '@wordpress/i18n';

import '../../../../bpl-tools/TemplateLibrary/style.scss';
import useTemplatesMain from '../../../../bpl-tools/TemplateLibrary/hooks/useTemplatesMain';
import useTemplates from '../../../../bpl-tools/TemplateLibrary/hooks/useTemplates';
import useTemplateCounts from '../../../../bpl-tools/TemplateLibrary/hooks/useAccessCounts';
import useFavorites from '../../../../bpl-tools/TemplateLibrary/hooks/useFavorites';
import useFavoriteTemplates from '../../../../bpl-tools/TemplateLibrary/hooks/useFavoriteTemplates';
import Modal from './Modal';
import Portal from './Portal';

const TemplateLibrary = ({
	prefix = 'prefix',
	logo,
	buttonLabel,
	modalTitle = __('Templates Library', 'embed-google-photos'),
	nonce,
	consent = null,
	ajaxActionMain = 'prefix_templates_main',
	ajaxActionTemplates = 'prefix_templates',
	ajaxActionImport = 'prefix_template_import',
	ajaxActionCounts = 'prefix_template_counts',
	sendContent = true,
	types = ['patterns', 'pages'],
	perPage = 9
}) => {
	const [show, setShow] = useState(false);
	const [type, setType] = useState('patterns');
	const [category, setCategory] = useState('all');
	const [pageNumber, setPageNumber] = useState(1);
	const [search, setSearch] = useState('');
	const [templates, setTemplates] = useState([]);

	// Nothing is fetched until the site is connected to the template server.
	const [granted, setGranted] = useState(!consent || !!consent.granted);
	const [consentBusy, setConsentBusy] = useState(false);
	const [consentError, setConsentError] = useState('');

	const active = show && granted;

	const isFavorites = 'favorites' === type;

	const { main, isLoading: mainLoading, error: mainError, retry: retryMain } = useTemplatesMain(nonce, type, ajaxActionMain, active);
	const { templates: fTemplates, totalCount, refetchTemplates, retry: retryList, isLoading: templatesLoading, error: listError } = useTemplates(nonce, type, category, pageNumber, search, ajaxActionTemplates, perPage, active && !isFavorites);

	// { all, categories: { <cat>: { total } } }, counted on the server.
	const counts = useTemplateCounts(nonce, type, active && !isFavorites, ajaxActionCounts);

	const { favorites, toggleFavorite, favoritesReady, favoritesError, retryFavorites } = useFavorites(nonce, prefix, active);
	const { favTemplates, isLoading: favLoading, error: favError, retry: retryFavTemplates } = useFavoriteTemplates(nonce, ajaxActionTemplates, favorites, active && isFavorites);

	// Connects or disconnects the library. The plugin's PHP stores the choice and answers { granted }.
	const onConsent = (allow) => {
		if (!consent?.ajaxAction || consentBusy) return;

		setConsentBusy(true);
		setConsentError('');

		wp.ajax
			.post(consent.ajaxAction, { _wpnonce: nonce, allow: allow ? '1' : '0' })
			.done((res) => {
				setConsentBusy(false);
				setGranted(!!res?.granted);

				if (!res?.granted) {
					setTemplates([]);
					setPageNumber(1);
				}
			})
			.fail((err) => {
				setConsentBusy(false);
				setConsentError('string' === typeof err && err ? err : __('Could not save your choice. Please try again.', 'embed-google-photos'));
			});
	};

	// The Favorites tab is filtered here, by category and search.
	const favVisible = useMemo(() => favTemplates.filter((item) => {
		if ('all' !== category && !(item.category || []).includes(category)) return false;

		if (search) {
			const q = search.toLowerCase();
			const matches = (item.title || '').toLowerCase().includes(q)
				|| (item.category || []).some((c) => c.toLowerCase().includes(q))
				|| (item.keywords || []).some((k) => k.toLowerCase().includes(q));
			if (!matches) return false;
		}

		return true;
	}), [favTemplates, category, search]);

	// Sidebar counts for the Favorites tab, from the favorite items.
	const favCounts = useMemo(() => {
		const result = { all: 0, categories: {} };

		favTemplates.forEach((item) => {
			result.all++;

			(item.category || []).forEach((cat) => {
				result.categories[cat] = result.categories[cat] || { total: 0 };
				result.categories[cat].total++;
			});
		});

		return result;
	}, [favTemplates]);

	// Category list for the Favorites sidebar: only categories that have favorites, with the server's labels.
	const favMain = useMemo(() => {
		const labelOf = {};
		['patterns-category', 'pages-category'].forEach((key) => {
			(main?.[key] || []).forEach((c) => { labelOf[c.name] = c.label; });
		});

		return {
			'patterns-category': Object.keys(favCounts.categories).map((name) => ({
				name,
				label: labelOf[name] || name,
				count: favCounts.categories[name].total
			}))
		};
	}, [favCounts, main]);

	// Closing resets the filters, so the next open starts clean.
	useEffect(() => {
		if (!show) {
			setTemplates([]);
			setPageNumber(1);
			setType(types[0] || 'patterns');
			setCategory('all');
			setSearch('');
		}
	}, [show]);

	useEffect(() => {
		if (pageNumber === 1) {
			setTemplates(fTemplates);
		} else if (fTemplates.length > 0) {
			setTemplates(prev => [...prev, ...fTemplates]);
		}
	}, [fTemplates]);

	return <>
		<button className='bPlTemplatesButton' onClick={() => setShow(true)}>
			{logo}
			{buttonLabel}
		</button>

		<Portal show={show}>
			<Modal {...{
				consent,
				granted,
				onConsent,
				consentBusy,
				consentError,
				logo,
				show,
				setShow,
				main: isFavorites ? favMain : main,
				mainLoading: isFavorites ? false : mainLoading,
				templates: isFavorites ? favVisible : templates,
				setTemplates,
				totalCount,
				// Favorites are loading until the saved favorites have loaded too (not "No Templates Found!!")
				templatesLoading: isFavorites ? (favLoading || (!favoritesReady && !favoritesError)) : templatesLoading,
				templatesError: isFavorites ? (favoritesError || favError) : listError,
				// "Try again" asks for what failed: the saved favorites, the favorite templates, or the
				// list (the same page, for Load More).
				retryTemplates: isFavorites ? (favoritesError ? retryFavorites : retryFavTemplates) : retryList,
				// The categories failing leaves the list and Load More alone: the sidebar says so.
				mainError: isFavorites ? '' : mainError,
				retryMain,
				types,
				type,
				refetchTemplates,
				setType,
				category,
				setCategory,
				counts: isFavorites ? favCounts : counts,
				pageNumber,
				setPageNumber,
				search,
				setSearch,
				nonce,
				modalTitle,
				ajaxActionImport,
				sendContent,
				perPage,
				favorites,
				toggleFavorite,
				favoritesReady,
				favoritesError,
				retryFavorites
			}} />
		</Portal>
	</>;
};
export default TemplateLibrary;
