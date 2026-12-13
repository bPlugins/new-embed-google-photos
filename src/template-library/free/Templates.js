/**
 * The Template Library's template grid for this free plugin: every card has an Import button.
 *
 * A copy of bpl-tools v2.3.0 TemplateLibrary/Components/Templates.js (GPL-2.0-or-later) without the
 * access filter and the link to a pricing page. The server sends only templates that work in this
 * plugin (includes/templates.php). webpack.config.js puts it in place of the shared one.
 */

import { useState } from 'react';
import { __ } from '@wordpress/i18n';
import { BlockPreview } from '@wordpress/block-editor';
import { parse } from '@wordpress/blocks';
import { Spinner } from '@wordpress/components';

import { sanitizeURL } from '../../../../bpl-tools/utils/common';
import { externalIcon, plusIcon, heartIcon, heartFillIcon } from '../../../../bpl-tools/utils/icons';

const Templates = ({
	type,
	setShow,
	mainLoading,
	templates,
	templatesLoading,
	children,
	nonce,
	ajaxActionImport,
	sendContent = true,
	favorites,
	toggleFavorite
}) => {
	const [isLoading, setIsLoading] = useState(false);

	const visible = templates || [];

	// Show the spinner only while a fetch is in flight AND nothing is on screen
	// yet — never when items already exist (e.g. Load More), so the gallery
	// stays put, and never fall through to "Not Found" during that window.
	const isBusy = (templatesLoading || mainLoading) && !templates?.length;

	const importTemplate = (ID, itemType, original_content) => {
		setIsLoading(ID);

		wp.ajax
			// Only the id and type are needed: the plugin's PHP reads the markup from the template server.
			.post(ajaxActionImport, { _wpnonce: nonce, id: ID, type: itemType, ...(sendContent ? { original_content } : {}) })
			.done((res) => {
				setIsLoading(false);

				// The PHP answers with the markup to insert; when it answers without any, the copy
				// already in the browser is inserted
				const markup = 'string' === typeof res && res ? res : original_content;

				if (markup) {
					const content = markup
						.replaceAll('\\"', '"')
						.replaceAll(`\\\\u003cbr\\\\u003e`, '<br/>')
						.replaceAll(`\\\\u003cstrong\\\\u003e`, '<strong>')
						.replaceAll(`\\\\u003c/strong\\\\u003e`, '</strong>')
						.replaceAll(`\\\\u003cem\\\\u003e`, '<em>')
						.replaceAll(`\\\\u003c/em\\\\u003e`, '</em>');

					try {
						const blocks = parse(content);
						wp.data.dispatch('core/block-editor').insertBlocks(blocks);
						setShow(false);
					} catch (error) {
						// eslint-disable-next-line no-console
						console.error(error);
					}
				}
			})
			.fail((error) => {
				// eslint-disable-next-line no-console
				console.error(error);
				setIsLoading(false);
			});
	};

	return <div className='modalBodyCanvas'>
		{isBusy ?
			<div className='bPlPlaceCenter'>
				<Spinner className='bPlSpinner' />
			</div> :
			visible.length ? <>
				<div className='bPlTemplatesGallery'>
					{visible.map((item) => {
						const { ID, original_content, title } = item;

						// URLs come from the template server: only http(s) or relative, never javascript: or data:
						const preview_url = sanitizeURL(item.preview_url, ['http:', 'https:']);
						const thumbnail = sanitizeURL(item.thumbnail, ['http:', 'https:']);

						// On the Favorites tab items carry their own type via __type
						const itemType = item.__type || type;
						const isFav = (favorites?.[itemType] || []).includes(ID);

						return <div className={`template ${itemType === 'pages' ? 'isPages' : ''}`} key={`${itemType}-${ID}`}>
							<div className='templatePreview'>
								<div className='templateActions'>
									{preview_url && <a className='templatePreviewBtn' href={preview_url} target='_blank' rel='noreferrer'>
										<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 640"><path d="M320 96C239.2 96 174.5 132.8 127.4 176.6C80.6 220.1 49.3 272 34.4 307.7C31.1 315.6 31.1 324.4 34.4 332.3C49.3 368 80.6 420 127.4 463.4C174.5 507.1 239.2 544 320 544C400.8 544 465.5 507.2 512.6 463.4C559.4 419.9 590.7 368 605.6 332.3C608.9 324.4 608.9 315.6 605.6 307.7C590.7 272 559.4 220 512.6 176.6C465.5 132.9 400.8 96 320 96zM176 320C176 240.5 240.5 176 320 176C399.5 176 464 240.5 464 320C464 399.5 399.5 464 320 464C240.5 464 176 399.5 176 320zM320 256C320 291.3 291.3 320 256 320C244.5 320 233.7 317 224.3 311.6C223.3 322.5 224.2 333.7 227.2 344.8C240.9 396 293.6 426.4 344.8 412.7C396 399 426.4 346.3 412.7 295.1C400.5 249.4 357.2 220.3 311.6 224.3C316.9 233.6 320 244.4 320 256z" /></svg>
									</a>}

									<button
										className={`templateFavoriteBtn ${isFav ? 'isFav' : ''}`}
										aria-pressed={isFav}
										aria-label={isFav ? __('Remove from favorites', 'embed-google-photos') : __('Add to favorites', 'embed-google-photos')}
										onClick={() => toggleFavorite(itemType, ID)}
									>
										{isFav ? heartFillIcon : heartIcon}
									</button>
								</div>

								<div className='templateMedia'>
									{thumbnail ?
										<img src={thumbnail} alt={title} className='templateThumbnail' referrerPolicy='no-referrer' /> :
										original_content ? <BlockPreview blocks={parse(original_content)} viewportWidth={1600} /> : null}
								</div>
							</div>

							<div className='templateFooter'>
								{title && <>
									{preview_url ?
										<a className='templateTitle' href={preview_url} target='_blank' rel='noreferrer'>
											<span>{title}</span>
											{externalIcon}
										</a> :
										<div className='templateTitle'>
											<span>{title}</span>
										</div>
									}
								</>}

								<button type='button' className={`templateImportBtn ${isLoading === ID ? 'disabled' : ''}`} onClick={() => importTemplate(ID, itemType, original_content)}>
									{isLoading === ID ? <Spinner className='bPlSpinner' /> : <>
										{plusIcon}
										{__('Import', 'embed-google-photos')}
									</>}
								</button>
							</div>
						</div>
					})}
				</div>

				{children}
			</> :
				<div className='bPlPlaceCenter templatesNotFound'>
					{__('No Templates Found!!', 'embed-google-photos')}
				</div>}
	</div>;
};
export default Templates;
