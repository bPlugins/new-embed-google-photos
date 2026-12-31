import { getBorderCSS, getTypoCSS } from '../../../../bpl-tools/utils/getCSS';
import { gradient as defaultGradient } from '../../../../bpl-tools/utils/data';
import { withSafeColors } from '../../utils/safeColor';
import { withTextSettings } from '../../utils/textSettings';

/**
 * Per-instance CSS for the gallery, rendered in BOTH the editor and the
 * frontend so every Style-tab setting matches in both places.
 *
 * Scoped to the gallery's own id (#bpgpb-<cId>) so it never depends on the
 * outer block wrapper, which differs between the editor and the frontend.
 *
 * @param {Object} props.attributes Block attributes.
 * @param {string} props.cId        Stable client id shared with the Gallery.
 */
// Block attributes are untrusted: no value may end a declaration or rule, open a comment, or pull in other CSS.
// Colors are checked first (withSafeColors); no other setting may load a file either.
const LOADS_FILE = /(?:url|src|image|image-set|cross-fade|element)\s*\(/i;
// An open bracket or quote would swallow the rest of the gallery's styles.
const isClosed = (val) => {
	const open = [];
	for (const char of val.replace(/"[^"]*"|'[^']*'/g, '')) {
		if ('(["\''.includes(char)) {
			open.push(char);
		} else if ((')' === char && '(' !== open.pop()) || (']' === char && '[' !== open.pop())) {
			return false;
		}
	}
	return !open.length;
};
// Characters go first, so removing one can't put a blocked word back together.
const cleanCSSValue = (val) => {
	const clean = String(val).replace(/[;{}<>\\]/g, '');
	if (!isClosed(clean)) {
		return '';
	}
	return LOADS_FILE.test(clean) || /@import|expression\s*\(|\/\*/i.test(clean) ? '' : clean;
};
const cleanCSSValues = (val) => {
	if ('string' === typeof val) return cleanCSSValue(val);
	if (Array.isArray(val)) return val.map(cleanCSSValues);
	if (val && 'object' === typeof val) {
		return Object.fromEntries(Object.entries(val).map(([k, v]) => [k, cleanCSSValues(v)]));
	}
	return val;
};

// The button settings' defaults in block.json, in the same order.
const BUTTON_DEFAULTS = {
	loadMoreBtnTypo: { fontSize: { desktop: 16, tablet: 16, mobile: 14 }, fontFamily: 'Open Sans', fontWeight: 500, lineHeight: '135%' },
	loadMoreBtnPadding: { top: '6px', right: '12px', bottom: '6px', left: '12px' },
	loadMoreBtnBorder: { width: '1px', style: 'solid', color: '#0575e6', side: 'all', radius: '3px' },
};
// The background the color control saves: a color, or a gradient when "Gradient" is chosen (the control shows this
// default until one is picked).
const backgroundOf = ({ bgType, bg, gradient }) => 'gradient' === bgType ? gradient || defaultGradient : bg;
// The four sides in CSS order; a side without a value is 0, so the others stay in their place.
const boxValue = (box) => ['top', 'right', 'bottom', 'left'].map((side) => box?.[side] || 0).join(' ');
// The chosen border only: width 0, or a border on some sides, also removes the one in style.scss.
const borderCSS = (border) => `${border && undefined !== border.width && '' !== border.width ? 'border: 0;' : ''}${getBorderCSS(border)}`;
// A saved number within the limits of its control; typed block code can hold any number.
const limited = (value, min, max, fallback) => {
	const number = Number(value ?? fallback);
	return Math.min(max, Math.max(min, Number.isNaN(number) ? fallback : number));
};
const isChanged = (attributes, key) => undefined !== attributes?.[key] && JSON.stringify(attributes[key]) !== JSON.stringify(BUTTON_DEFAULTS[key]);

const Style = ({ attributes: rawAttributes, cId: rawCId }) => {
	// The photo list is not used here, so it isn't copied on every render.
	const { selectedPhotos, ...styleAttributes } = rawAttributes || {}; // eslint-disable-line no-unused-vars
	const attributes = cleanCSSValues(withSafeColors(withTextSettings(styleAttributes)));
	const cId = String(rawCId ?? '').replace(/[^A-Za-z0-9_-]/g, '');
	const {
		imgBorder,
		imageFilter = 'none',
		imageFilterHover = false,
		sortColors = {},
		sortBorderColor,
		sortTypo,
		countColors = {},
		countTypo,
		hover = {},
		captionTypo,
		captionColor,
		loadMoreBtnTypo,
		loadMoreBtnColors = {},
		loadMoreBtnBorder,
		loadMoreBtnPadding = BUTTON_DEFAULTS.loadMoreBtnPadding,
		showSearch,
		searchBgColor,
		searchTextColor,
		searchBorderColor,
		searchBorderRadius,
		searchBorderWidth,
		searchTypo,
		searchAlign,
		searchWidth,
		searchIconColor,
		searchIconSize,
		searchHeight,
	} = attributes;

	const sl = `#bpgpb-${cId}`;
	const iconSize = limited(searchIconSize || 18, 12, 30, 18);
	const btnColor = loadMoreBtnColors.color || '#fff';
	const btnBg = backgroundOf(loadMoreBtnColors) || '#2f5aae';
	const isBtnGradient = 'gradient' === loadMoreBtnColors.bgType;

	// Security: everything below is injected into a raw <style> via
	// dangerouslySetInnerHTML. Block attributes are author-controlled, so a
	// value like `red}</style><img src=x onerror=alert(1)>` would break out of
	// the style element and execute script for every visitor (stored XSS).
	// `<` and `>` are never valid anywhere inside CSS, so stripping them from
	// the final string makes it impossible to close the <style> tag or open any
	// element, neutralising the injection while leaving legitimate styling intact.
	const hardenCSS = (css) => css.replace(/\s+/g, ' ').replace(/[<>]/g, '');
	const typo = getTypoCSS(`${sl} .bpgpb-load-more`, loadMoreBtnTypo) || {};
	// Numbered page buttons keep their own compact look until one of the button settings is changed.
	const isPageTypo = isChanged(rawAttributes, 'loadMoreBtnTypo');
	const isPagePadding = isChanged(rawAttributes, 'loadMoreBtnPadding');
	const isPageBorder = isChanged(rawAttributes, 'loadMoreBtnBorder');
	const pageTypo = isPageTypo ? getTypoCSS(`${sl} .bpgpb-page`, loadMoreBtnTypo) || {} : {};
	const capTypo = getTypoCSS(`${sl} .bpgpb-caption`, captionTypo) || {};
	const searchTypoCSS = getTypoCSS(`${sl} .bpgpb-search-input`, searchTypo) || {};
	const sortTypoCSS = getTypoCSS(`${sl} .bpgpb-sort`, sortTypo) || {};
	const countTypoCSS = getTypoCSS(`${sl} .bpgpb-count-badge`, countTypo) || {};

	// Hover-effect tuning (all scoped per instance).
	const zoomScale = 1 + (limited(hover.zoom, 0, 50, 8) / 100);
	const overlayColor = hover.overlayColor || 'rgba(0,0,0,0.4)';
	const dur = limited(hover.duration, 0, 2000, 450);

	const alignJustify = searchAlign === 'left' ? 'flex-start' : (searchAlign === 'right' ? 'flex-end' : 'center');

	// Visual filter presets. Each maps to a raw CSS `filter` value applied to the
	// gallery images; `imageFilterHover` reveals the original (unfiltered) image
	// on hover with a smooth transition.
	const FILTER_MAP = {
		grayscale: 'grayscale(100%)',
		sepia: 'sepia(80%)',
		vintage: 'sepia(45%) contrast(1.08) brightness(1.05) saturate(1.25)',
		warm: 'saturate(1.35) sepia(20%) contrast(1.05)',
		cool: 'saturate(1.1) hue-rotate(15deg) brightness(1.03)',
	};
	const filterValue = FILTER_MAP[imageFilter] || '';

	return (
		<style
			dangerouslySetInnerHTML={{
				__html: hardenCSS(`
					${typo.styles || ''}
					${capTypo.styles || ''}
					${searchTypoCSS.styles || ''}
					${sortTypoCSS.styles || ''}
					${countTypoCSS.styles || ''}

					${sl} .bpgpb-sort {
						${sortColors.color ? `color: ${sortColors.color};` : ''}
						${backgroundOf(sortColors) ? `background: ${backgroundOf(sortColors)};` : ''}
						${sortBorderColor ? `border-color: ${sortBorderColor};` : ''}
					}
					${sl} .bpgpb-count-badge {
						${countColors.color ? `color: ${countColors.color};` : ''}
						${backgroundOf(countColors) ? `background: ${backgroundOf(countColors)};` : ''}
					}

					${sl} .bpgpb-item.bpgpb-hover--zoom .bpgpb-item__media img {
						transition: opacity 0.45s ease, scale ${dur}ms ease, filter ${dur}ms ease;
					}
					${sl} .bpgpb-item.bpgpb-hover--zoom:hover .bpgpb-item__media img {
						scale: ${zoomScale};
					}
					${sl} .bpgpb-memory-item.bpgpb-hover--zoom:hover .bpgpb-memory-circle {
						transform: scale(${zoomScale});
					}
					${sl} .bpgpb-item.bpgpb-hover--overlay .bpgpb-item__media::after {
						background: ${overlayColor};
						transition: opacity ${dur}ms ease;
					}
					${sl} .bpgpb-caption--overlay {
						transition: opacity ${dur}ms ease, transform ${dur}ms ease;
					}

					${filterValue ? `
						${sl} .bpgpb-item__media img,
						${sl} .bpgpb-memory-circle-inner img {
							filter: ${filterValue};
							transition: opacity 0.45s ease, filter ${dur}ms ease;
						}
						${sl} .bpgpb-item__media .bpgpb-item__lqip {
							filter: ${filterValue} blur(14px);
						}
						${imageFilterHover ? `
							${sl} .bpgpb-item:hover .bpgpb-item__media .bpgpb-item__img,
							${sl} .bpgpb-memory-item:hover .bpgpb-memory-circle-inner .bpgpb-item__img {
								filter: none;
							}
						` : ''}
					` : ''}

					${captionColor ? `${sl} .bpgpb-caption { color: ${captionColor}; }` : ''}

					${sl} .bpgpb-item {
						${borderCSS(imgBorder)}
					}

					${sl} .bpgpb-memory-circle {
						${borderCSS(imgBorder)}
						border-radius: 50% !important;
						transition: transform ${dur}ms cubic-bezier(0.175, 0.885, 0.32, 1.275), border-color ${dur}ms ease, box-shadow ${dur}ms ease;
					}

					${sl} .bpgpb-load-more {
						color: ${btnColor};
						background: ${btnBg};
						${borderCSS(loadMoreBtnBorder)}
						padding: ${boxValue(loadMoreBtnPadding)};
					}

					${isPageTypo || isPagePadding || isPageBorder ? `
						${sl} .bpgpb-page {
							height: auto;
							min-height: 34px;
							line-height: 1.35;
							${isPagePadding ? `padding: ${boxValue(loadMoreBtnPadding)};` : ''}
							${isPageBorder ? borderCSS(loadMoreBtnBorder) : ''}
						}
					` : ''}
					${pageTypo.styles || ''}

					${sl} .bpgpb-page.is-active {
						color: ${btnColor};
						background: ${btnBg};
						border-color: ${isBtnGradient ? 'transparent' : btnBg};
					}

					${showSearch ? `
						${sl} .bpgpb-search-container {
							display: flex;
							flex-direction: column;
							align-items: ${alignJustify};
						}
						${sl} .bpgpb-search-input-wrap {
							--bpgpb-search-bg: ${searchBgColor || '#f1f3f4'};
							--bpgpb-search-border: ${searchBorderWidth || '1px'} solid ${searchBorderColor || '#e0e0e0'};
							--bpgpb-search-radius: ${searchBorderRadius || '8px'};
							--bpgpb-search-height: ${searchHeight || '40px'};
							width: 100%;
							max-width: ${searchWidth || '300px'};
						}
						${sl} .bpgpb-search-input {
							background-color: ${searchBgColor || '#f1f3f4'};
							color: ${searchTextColor || '#3c4043'};
							border: ${searchBorderWidth || '1px'} solid ${searchBorderColor || '#e0e0e0'};
							border-radius: ${searchBorderRadius || '8px'};
							height: ${searchHeight || '40px'};
							${iconSize > 18 ? `padding-inline-start: ${iconSize + 18}px !important;` : ''}
						}
						${sl} .bpgpb-search-input::placeholder {
							color: ${searchTextColor || '#3c4043'};
							opacity: 0.6;
						}
						${sl} .bpgpb-search-icon {
							color: ${searchIconColor || searchTextColor || '#5f6368'};
							font-size: ${iconSize}px;
						}
						${sl} .bpgpb-search-icon svg {
							width: ${iconSize}px;
							height: ${iconSize}px;
						}
						${sl} .bpgpb-search-clear {
							color: ${searchTextColor || '#5f6368'};
						}
					` : ''}
				`),
			}}
		/>
	);
};
export default Style;
