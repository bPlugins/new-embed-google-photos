import { useState } from 'react';
import { __ } from '@wordpress/i18n';
import { InspectorControls } from '@wordpress/block-editor';
import { PanelBody, PanelRow, TabPanel, SelectControl, RangeControl, __experimentalUnitControl as UnitControl, __experimentalBoxControl as BoxControl, TextControl, ToggleControl } from '@wordpress/components';

import { produce } from 'immer';

// Settings Components
import { ColorsControl, Label, Typography } from '../../../../../bpl-tools/Components';
import { BDevice, BorderControl } from '../../../../../bpl-tools/Components/Deprecated';

import { tabController } from '../../../../../bpl-tools/utils/functions';
import { emUnit, perUnit, pxUnit } from '../../../../../bpl-tools/utils/options';
import { favoriteOpt, generalStyleTabs, layoutShowOpt, mediaTypeOpt, photosOpt, ratioOpt } from '../../../utils/options';
import General from './General/General';
import Style from './Style/Style';
import AltText from './AltText';
import FocalPoint from './FocalPoint';
import ReorderPhotos from './ReorderPhotos';
import ImportExport from './ImportExport';
import ProPanel from '../../Panel/ProPanel';
import { PRO_FEATURES } from '../../../utils/pro-features';
import { videos } from '../../../admin/utils/data';


const Settings = ({ attributes, setAttributes }) => {
	const { selectedPhotos, photosType, favorite, albumId, mediaType, layout, carousel, caption, lightbox, video, paginationType, perPage, loadMoreText, columns, columnGap, rowGap, coverImage, focalPoint, imgBorder, hoverEffect, imageFilter, imageFilterHover, kenBurns, kenBurnsSpeed, metaOverlay, showSort, previewLimit, showCountBadge, deepLink, lightboxShare, sortColors, sortBorderColor, sortTypo, countColors, countTypo, hover, captionTypo, captionColor, loadMoreBtnTypo, loadMoreBtnColors, loadMoreBtnBorder, loadMoreBtnPadding, layoutShow, album, showSearch, searchIcon, searchPlaceholder, searchAlign, searchWidth, searchBgColor, searchTextColor, searchBorderColor, searchBorderRadius, searchBorderWidth, searchTypo, searchIconColor, searchIconSize, searchStyle, searchHeight, showVoiceSearch, searchAutocomplete, searchHighlight, searchResultCount, searchChips } = attributes;
	const [device, setDevice] = useState('desktop');
	const { title, isTitle } = album;

	const generalProps = { setAttributes, photosType, favorite, albumId, mediaType, layout, carousel, caption, lightbox, video, paginationType, perPage, loadMoreText, columns, columnGap, rowGap, coverImage, layoutShow, album, showSearch, searchIcon, searchPlaceholder, searchAlign, searchWidth, searchStyle, showVoiceSearch, searchAutocomplete, searchHighlight, searchResultCount, searchChips, showSort, previewLimit, showCountBadge, deepLink, lightboxShare };

	const styleProps = { setAttributes, layout, paginationType, imgBorder, hoverEffect, imageFilter, imageFilterHover, kenBurns, kenBurnsSpeed, metaOverlay, hover, captionTypo, captionColor, caption, loadMoreBtnTypo, loadMoreBtnColors, loadMoreBtnBorder, loadMoreBtnPadding, showSearch, searchBgColor, searchTextColor, searchBorderColor, searchBorderRadius, searchBorderWidth, searchTypo, searchIconColor, searchIconSize, searchHeight, showSort, showCountBadge, sortColors, sortBorderColor, sortTypo, countColors, countTypo };

	return <>
		<InspectorControls>
			<TabPanel className='bPlTabPanel' activeClass='activeTab' tabs={generalStyleTabs} onSelect={tabController}>{tab => <>
				{'general' === tab.name && <>
					<General {...generalProps} />
					{/* Premium panels, in the Pro plugin's order. */}
					<ProPanel title={__('Import', 'embed-google-photos')} features={PRO_FEATURES.import} />
					<ReorderPhotos selectedPhotos={selectedPhotos} setAttributes={setAttributes} />
					<FocalPoint selectedPhotos={selectedPhotos} focalPoint={focalPoint} coverImage={coverImage} setAttributes={setAttributes} />
					<AltText selectedPhotos={selectedPhotos} setAttributes={setAttributes} />
					<ProPanel title={__('Per-Image Links', 'embed-google-photos')} features={PRO_FEATURES.photoLinks} />
					<ProPanel title={__('Album Auto-Sync', 'embed-google-photos')} features={PRO_FEATURES.albumSync} demoUrl={videos.keepOnGoogle} />
					{'memories' !== layout && <ProPanel title={__('Watermark', 'embed-google-photos')} features={PRO_FEATURES.watermark} />}
					<ProPanel title={__('Client Proofing', 'embed-google-photos')} features={PRO_FEATURES.proofing} demoUrl={videos.delivery} />
				</>}

				{'style' === tab.name && <>
					<ProPanel title={__('Design Presets', 'embed-google-photos')} features={PRO_FEATURES.designPresets} />
					<Style {...styleProps} />
					<ImportExport attributes={attributes} setAttributes={setAttributes} />
				</>}
			</>}</TabPanel>
		</InspectorControls>
	</>;
};
export default Settings;