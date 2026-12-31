import { __ } from '@wordpress/i18n';
import { PanelBody, SelectControl, RangeControl, ToggleControl, Button, __experimentalBoxControl as BoxControl, } from '@wordpress/components';
import { produce } from 'immer';
import { Typography, ColorsControl, ColorControl } from '../../../../../../bpl-tools/Components';
import { BorderControl } from '../../../../../../bpl-tools/Components/Deprecated';

import { emUnit, pxUnit } from '../../../../../../bpl-tools/utils/options';
import { hoverEffectOpt, imageFilterOpt } from '../../../../utils/options';
import { VideoRow } from '../../VideoLink';

// The number in a saved "4px"; 0 is a value too, only an empty setting shows the default.
const pixels = (value, fallback) => {
    const number = parseInt(value, 10);
    return Number.isNaN(number) ? fallback : number;
};

const Style = ({ setAttributes, layout, paginationType, previewLimit = 0, imgBorder, hoverEffect, imageFilter = 'none', imageFilterHover = false, kenBurns = false, kenBurnsSpeed = 12, metaOverlay = false, hover = {}, caption = {}, captionTypo, captionColor, loadMoreBtnTypo, loadMoreBtnColors, loadMoreBtnBorder, loadMoreBtnPadding, showSearch, searchBgColor, searchTextColor, searchBorderColor, searchBorderRadius, searchBorderWidth, searchTypo, searchIconColor, searchIconSize, searchHeight, showSort, showCountBadge, sortColors, sortBorderColor, sortTypo, countColors, countTypo }) => {
    // With a Preview Limit the gallery shows only the "View all" button, in the same style.
    const btnPanelTitle = previewLimit > 0
        ? __('View All Button', 'embed-google-photos')
        : 'pagination' === paginationType
            ? __('Pagination', 'embed-google-photos')
            : __('Load More Button', 'embed-google-photos');

    const setHover = (key, val) => setAttributes({ hover: { ...hover, [key]: val } });
    const effect = hoverEffect || 'none';
    const fontNote = __('This font shows only if your theme or the visitor\'s device has it.', 'embed-google-photos');

    return <>
        <PanelBody className='bPlPanelBody' title={__('Image', 'embed-google-photos')} initialOpen={false}>
            <BorderControl className='' label={__('Border', 'embed-google-photos')} value={imgBorder}
                onChange={(val) => setAttributes({ imgBorder: val })} />

            <SelectControl className='bpgpb-mt10' label={__('Hover Effect', 'embed-google-photos')} labelPosition='side' value={effect} options={'memories' === layout ? hoverEffectOpt.filter(({ value }) => ['none', 'zoom', effect].includes(value)) : hoverEffectOpt} onChange={(val) => setAttributes({ hoverEffect: val })} />

            {'slide' === effect && 'memories' !== layout && !(caption.show && 'below' !== caption.position) && <p className='bpgpb-alt-hint'>{__('Caption Slide-in needs "Show Caption" with the position "Overlay" (General tab).', 'embed-google-photos')}</p>}

            <SelectControl className='bpgpb-mt10' label={__('Photo Filter', 'embed-google-photos')} labelPosition='side' value={imageFilter || 'none'} options={imageFilterOpt} onChange={(val) => setAttributes({ imageFilter: val })} />

            {'none' !== imageFilter && <ToggleControl className='bpgpb-mt10' label={__('Reveal original on hover', 'embed-google-photos')} help={__('Show the unfiltered image when a visitor hovers over it, with a smooth transition.', 'embed-google-photos')} checked={!!imageFilterHover} onChange={(val) => setAttributes({ imageFilterHover: val })} />}

            {'zoom' === effect && <RangeControl className='bpgpb-mt10' label={__('Zoom Amount (%)', 'embed-google-photos')} value={hover.zoom ?? 8} onChange={val => setHover('zoom', val)} min={0} max={50} step={1} />}

            {'overlay' === effect && 'memories' !== layout && <ColorControl className='bpgpb-mt10' label={__('Overlay Color', 'embed-google-photos')} value={hover.overlayColor || 'rgba(0,0,0,0.4)'} defaultColor='rgba(0,0,0,0.4)' onChange={val => setHover('overlayColor', val)} />}

            {'none' !== effect && <RangeControl className='bpgpb-mt10' label={__('Animation Speed (ms)', 'embed-google-photos')} value={hover.duration ?? 450} onChange={val => setHover('duration', val)} min={0} max={2000} step={50} />}

            <ToggleControl className='bpgpb-mt10' label={__('Ken Burns Motion', 'embed-google-photos')} help={__('Slow, continuous zoom / pan on gallery images — great for hero backgrounds and kiosks.', 'embed-google-photos')} checked={!!kenBurns} onChange={(val) => setAttributes({ kenBurns: val })} />

            {kenBurns && <>
                <RangeControl className='bpgpb-mt10' label={__('Motion Speed (seconds per cycle)', 'embed-google-photos')} help={__('Lower = faster motion, higher = slower.', 'embed-google-photos')} value={kenBurnsSpeed ?? 12} onChange={(val) => setAttributes({ kenBurnsSpeed: val })} min={4} max={30} step={1} />
                <Button variant='link' className='bpgpb-mt5' onClick={() => setAttributes({ kenBurnsSpeed: 12 })}>{__('Reset to default', 'embed-google-photos')}</Button>
            </>}

            {'memories' !== layout && <ToggleControl className='bpgpb-mt10' label={__('Meta Overlay on Hover', 'embed-google-photos')} help={__('Show each photo\'s date and dimensions on hover.', 'embed-google-photos')} checked={!!metaOverlay} onChange={(val) => setAttributes({ metaOverlay: val })} />}

            <VideoRow topic="hover" />
        </PanelBody>


        {caption.show && <PanelBody className='bPlPanelBody' title={__('Caption', 'embed-google-photos')} initialOpen={false}>
            <Typography className='bpgpb-mt10' label={__('Typography', 'embed-google-photos')} value={captionTypo} onChange={val => setAttributes({ captionTypo: val })} produce={produce} googleFontsNote={fontNote} />

            <ColorControl className='bpgpb-mt10' label={__('Color', 'embed-google-photos')} value={captionColor} onChange={val => setAttributes({ captionColor: val })} />
        </PanelBody>}

        {showSearch && <PanelBody className='bPlPanelBody' title={__('Search Bar', 'embed-google-photos')} initialOpen={false}>
            <Typography className='bpgpb-mt10' label={__('Typography', 'embed-google-photos')} value={searchTypo} onChange={val => setAttributes({ searchTypo: val })} produce={produce} googleFontsNote={fontNote} />

            <ColorControl className='bpgpb-mt10' label={__('Text Color', 'embed-google-photos')} value={searchTextColor} fallback='#3c4043' onChange={val => setAttributes({ searchTextColor: val })} />

            <ColorControl className='bpgpb-mt10' label={__('Background Color', 'embed-google-photos')} value={searchBgColor} fallback='#f1f3f4' onChange={val => setAttributes({ searchBgColor: val })} />

            <ColorControl className='bpgpb-mt10' label={__('Border Color', 'embed-google-photos')} value={searchBorderColor} fallback='#e0e0e0' onChange={val => setAttributes({ searchBorderColor: val })} />

            <ColorControl className='bpgpb-mt10' label={__('Icon Color', 'embed-google-photos')} value={searchIconColor} fallback={searchTextColor || '#5f6368'} onChange={val => setAttributes({ searchIconColor: val })} />

            <RangeControl className='bpgpb-mt10' label={__('Icon Size (px)', 'embed-google-photos')} value={searchIconSize || 18} onChange={val => setAttributes({ searchIconSize: val })} min={12} max={30} step={1} />

            <RangeControl className='bpgpb-mt10' label={__('Search Bar Height (px)', 'embed-google-photos')} value={parseInt(searchHeight, 10) || 40} onChange={val => setAttributes({ searchHeight: `${val}px` })} min={30} max={60} step={1} />

            <RangeControl className='bpgpb-mt10' label={__('Border Width (px)', 'embed-google-photos')} value={pixels(searchBorderWidth, 1)} onChange={val => setAttributes({ searchBorderWidth: `${val}px` })} min={0} max={10} step={1} />

            <RangeControl className='bpgpb-mt10' label={__('Border Radius (px)', 'embed-google-photos')} value={pixels(searchBorderRadius, 8)} onChange={val => setAttributes({ searchBorderRadius: `${val}px` })} min={0} max={50} step={1} />
        </PanelBody>}

        {('none' !== paginationType || previewLimit > 0) && !['memories', 'carousel'].includes(layout) && <PanelBody className='bPlPanelBody' title={btnPanelTitle} initialOpen={false}>
            <Typography className='bpgpb-mt10' label={__('Typography', 'embed-google-photos')} value={loadMoreBtnTypo} onChange={val => setAttributes({ loadMoreBtnTypo: val })} produce={produce} googleFontsNote={fontNote} />

            <ColorsControl className='bpgpb-mt10 bpgpb-mb10' label={__('Colors', 'embed-google-photos')} value={loadMoreBtnColors} onChange={val => setAttributes({ loadMoreBtnColors: val })} defaults={{ color: '#fff', bg: '#2f5aae' }} />

            <BoxControl label={__('Padding', 'embed-google-photos')} values={loadMoreBtnPadding} onChange={val => setAttributes({ loadMoreBtnPadding: val })} units={[pxUnit(3), emUnit(2)]} resetValues={{ top: 0, right: 0, bottom: 0, left: 0 }} />

            <BorderControl className='' label={__('Border', 'embed-google-photos')} value={loadMoreBtnBorder}
                onChange={(val) => setAttributes({ loadMoreBtnBorder: val })} />
        </PanelBody>}

        {(showSort || showCountBadge) && <PanelBody className='bPlPanelBody' title={__('Sort & Count Badge', 'embed-google-photos')} initialOpen={false}>
            {showSort && <>
                <p className='bpgpb-style-subhead'>{__('Sort Dropdown', 'embed-google-photos')}</p>
                <Typography className='bpgpb-mt10' label={__('Typography', 'embed-google-photos')} value={sortTypo} onChange={val => setAttributes({ sortTypo: val })} produce={produce} googleFontsNote={fontNote} />
                <ColorsControl className='bpgpb-mt10 bpgpb-mb10' label={__('Colors', 'embed-google-photos')} value={sortColors} onChange={val => setAttributes({ sortColors: val })} defaults={{ color: '#3c4043', bg: '#ffffff' }} />
                <ColorControl className='bpgpb-mt10' label={__('Border Color', 'embed-google-photos')} value={sortBorderColor} defaultColor='#e0e0e0' onChange={val => setAttributes({ sortBorderColor: val })} />
            </>}

            {showCountBadge && <>
                <p className='bpgpb-style-subhead bpgpb-mt20'>{__('Photo Count Badge', 'embed-google-photos')}</p>
                <Typography className='bpgpb-mt10' label={__('Typography', 'embed-google-photos')} value={countTypo} onChange={val => setAttributes({ countTypo: val })} produce={produce} googleFontsNote={fontNote} />
                <ColorsControl className='bpgpb-mt10 bpgpb-mb10' label={__('Colors', 'embed-google-photos')} value={countColors} onChange={val => setAttributes({ countColors: val })} defaults={{ color: '#3c4043', bg: '#f1f3f4' }} />
            </>}
        </PanelBody>}
    </>
}
export default Style;
