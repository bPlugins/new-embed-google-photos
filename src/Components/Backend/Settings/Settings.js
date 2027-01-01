import { __ } from '@wordpress/i18n';
import { InspectorControls } from '@wordpress/block-editor';
import { TabPanel } from '@wordpress/components';

// Settings Components
import { tabController } from '../../../../../bpl-tools/utils/functions';
import { generalStyleTabs } from '../../../utils/options';
import { withSafeColors } from '../../../utils/safeColor';
import { withTextSettings } from '../../../utils/textSettings';
import { withPhotoTexts } from '../../../utils/photoTexts';
import General from './General/General';
import Style from './Style/Style';
import AltText from './AltText';
import FocalPoint from './FocalPoint';
import ReorderPhotos from './ReorderPhotos';
import ImportExport from './ImportExport';


const Settings = ({ attributes, setAttributes }) => {
	const { selectedPhotos: savedPhotos, mediaType, layout, carousel, caption, lightbox, video, paginationType, perPage, loadMoreText, columns, columnGap, rowGap, coverImage, focalPoint, imgBorder, hoverEffect, imageFilter, imageFilterHover, kenBurns, kenBurnsSpeed, metaOverlay, showSort, previewLimit, showCountBadge, deepLink, lightboxShare, sortColors, sortBorderColor, sortTypo, countColors, countTypo, hover, captionTypo, captionColor, loadMoreBtnTypo, loadMoreBtnColors, loadMoreBtnBorder, loadMoreBtnPadding, showSearch, searchIcon, searchPlaceholder, searchAlign, searchWidth, searchBgColor, searchTextColor, searchBorderColor, searchBorderRadius, searchBorderWidth, searchTypo, searchIconColor, searchIconSize, searchStyle, searchHeight, showVoiceSearch, searchAutocomplete, searchHighlight, searchResultCount, searchChips } = withSafeColors(withTextSettings(attributes));

	const selectedPhotos = withPhotoTexts(savedPhotos);

	// Photos of a shared album come without a title and a date.
	const hasTexts = selectedPhotos.some((photo) => photo?.title || photo?.date);

	const generalProps = { hasTexts, setAttributes, mediaType, layout, carousel, caption, lightbox, video, paginationType, perPage, loadMoreText, columns, columnGap, rowGap, coverImage, showSearch, searchIcon, searchPlaceholder, searchAlign, searchWidth, searchStyle, showVoiceSearch, searchAutocomplete, searchHighlight, searchResultCount, searchChips, showSort, previewLimit, showCountBadge, deepLink, lightboxShare };

	const styleProps = { setAttributes, layout, paginationType, previewLimit, imgBorder, hoverEffect, imageFilter, imageFilterHover, kenBurns, kenBurnsSpeed, metaOverlay, hover, captionTypo, captionColor, caption, loadMoreBtnTypo, loadMoreBtnColors, loadMoreBtnBorder, loadMoreBtnPadding, showSearch, searchBgColor, searchTextColor, searchBorderColor, searchBorderRadius, searchBorderWidth, searchTypo, searchIconColor, searchIconSize, searchHeight, showSort, showCountBadge, sortColors, sortBorderColor, sortTypo, countColors, countTypo };

	return <>
		<InspectorControls>
			<TabPanel className='bPlTabPanel' activeClass='activeTab' tabs={generalStyleTabs} onSelect={tabController}>{tab => <>
				{'general' === tab.name && <>
					<General {...generalProps} />
					<ReorderPhotos selectedPhotos={selectedPhotos} setAttributes={setAttributes} />
					{'masonry' !== layout && <FocalPoint selectedPhotos={selectedPhotos} focalPoint={focalPoint} coverImage={coverImage} setAttributes={setAttributes} />}
					<AltText selectedPhotos={selectedPhotos} setAttributes={setAttributes} />
					<p className='bpgpb-pro-note'>{__('More layouts, album auto-sync, watermarks, client proofing and other features are available in Gallery for Google Photos Pro, a separate plugin.', 'embed-google-photos')}</p>
				</>}

				{'style' === tab.name && <>
					<Style {...styleProps} />
					<ImportExport attributes={attributes} setAttributes={setAttributes} />
				</>}
			</>}</TabPanel>
		</InspectorControls>
	</>;
};
export default Settings;