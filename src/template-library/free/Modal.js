/**
 * The Template Library's modal for this free plugin: header tabs, the Connect step, sidebar, grid and Load More.
 *
 * A copy of bpl-tools v3.2.1 TemplateLibrary/Components/Modal.js (GPL-2.0-or-later) without the Free / Pro
 * access filter: Load More compares with the category's total. It uses this plugin's free sidebar and grid.
 */

import { useEffect, useRef, useState } from 'react';
import { __ } from '@wordpress/i18n';
import { Spinner, TabPanel } from '@wordpress/components';

import Consent from '../../../../bpl-tools/TemplateLibrary/Components/Consent';
import { closeIcon, filterIcon } from '../../../../bpl-tools/utils/icons';
import Sidebar from './Sidebar';
import Templates from './Templates';

const Modal = (props) => {
	const {
		granted = true,
		logo,
		show,
		setShow,
		setTemplates,
		totalCount,
		templatesLoading,
		types = ['patterns', 'pages'],
		type,
		setType,
		category,
		setCategory,
		pageNumber,
		setPageNumber,
		modalTitle = __('Templates Library', 'embed-google-photos'),
		perPage = 9,
		counts,
		templates = [],
		templatesError = '',
		retryTemplates
	} = props;

	// Mobile only: the sidebar collapses into an overlay behind a toggle bar.
	const [sidebarOpen, setSidebarOpen] = useState(false);
	const closeSidebar = () => setSidebarOpen(false);

	const contentRef = useRef();

	// How many templates the active category holds.
	const getFilteredTotal = () => {
		if (!counts) return totalCount;

		if ('all' !== category) {
			return counts.categories?.[category]?.total ?? totalCount;
		}

		return counts.all;
	};

	// Known tab names get a translated title; any other type falls back to its capitalized name.
	const typeTitles = { patterns: __('Patterns', 'embed-google-photos'), pages: __('Pages', 'embed-google-photos') };

	// The Favorites tab always comes after the configured type tabs.
	const tabs = [
		...types.map(tabName => ({
			name: tabName,
			title: typeTitles[tabName] || (tabName || '').charAt(0).toUpperCase() + (tabName || '').slice(1)
		})),
		{ name: 'favorites', title: __('Favorites', 'embed-google-photos') }
	];

	const initialTabName = types[0] || 'patterns';

	useEffect(() => {
		if (!show) {
			setSidebarOpen(false);
			return undefined;
		}

		const onMouseDown = (e) => {
			if (!contentRef.current?.contains(e.target)) {
				setShow(false);
			}
		};
		const onKeyDown = (e) => {
			if ('Escape' === e.key) setShow(false);
		};

		document.addEventListener('mousedown', onMouseDown);
		document.addEventListener('keydown', onKeyDown);
		return () => {
			document.removeEventListener('mousedown', onMouseDown);
			document.removeEventListener('keydown', onKeyDown);
		};
	}, [show, setShow]);

	return <div className='bPlTemplatesModal' style={{ visibility: show ? 'visible' : 'hidden' }} >
		<div ref={contentRef} role='dialog' aria-modal='true' aria-label={modalTitle} style={{ marginTop: show ? '0' : '50px', transition: 'margin 0.5s ease-out' }} className='modalContainer'>
			<header className='modalHeader'>
				<div className='modalHeaderBrand'>
					{logo} {modalTitle}
				</div>

				{granted && tabs.length > 1 && <div className='modalHeaderTypes'>
					<TabPanel
						className='tabPanel autoTab'
						activeClass='activeTab'
						initialTabName={initialTabName}
						tabs={tabs}
						onSelect={tabName => {
							setType(tabName);
							setCategory('all');
							setPageNumber(1);
							setTemplates([]);
							closeSidebar();
						}}
					>{() => <></>}</TabPanel>
				</div>}

				<div onClick={() => setShow(false)} onKeyDown={(e) => {
					if ('Enter' === e.key || ' ' === e.key) {
						e.preventDefault();
						setShow(false);
					}
				}} className='modalHeaderClose' role='button' aria-label={__('Close', 'embed-google-photos')} tabIndex={0}>
					{closeIcon}
				</div>
			</header>

			{show && !granted && <div className='modalBody'>
				<Consent {...props} />
			</div>}

			{show && granted && <div className='modalBody'>
				<button
					className='sidebarToggle'
					onClick={() => setSidebarOpen(prev => !prev)}
					aria-expanded={sidebarOpen}
				>
					{filterIcon}
					{__('Filters & Categories', 'embed-google-photos')}
				</button>

				<Sidebar {...props} {...{ sidebarOpen, closeSidebar }} />

				{sidebarOpen && <div className='sidebarBackdrop' onClick={closeSidebar} />}

				<Templates {...props} {...{ setShow, perPage }}>
					{/* A failed request while templates are already listed (Load More): the error and a
						retry of the same page go under the list, and nothing already listed goes away. */}
					{templatesError && !templatesLoading && templates.length ?
						<div className='modalBodyBottom templatesLoadError' role='alert'>
							<p>{templatesError}</p>
							{retryTemplates && <button className='templatesLoadMore' onClick={retryTemplates}>{__('Try again', 'embed-google-photos')}</button>}
						</div> :
					'favorites' !== type && (templatesLoading || (perPage * pageNumber) < getFilteredTotal()) ?
						<div className='modalBodyBottom'>
							{templatesLoading ?
								<Spinner className='bPlSpinner' /> :
								<button className='templatesLoadMore' onClick={() => setPageNumber(prev => prev + 1)}>
									{__('Load More', 'embed-google-photos')}
								</button>}
						</div> :
						null}
				</Templates>
			</div>}
		</div>
	</div>;
};
export default Modal;
