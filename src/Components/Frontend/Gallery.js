import { useEffect, useMemo, useRef, useState } from 'react';
import { __, sprintf } from '@wordpress/i18n';
import Peekbox from 'peekbox';
import Plyr from 'plyr';
import { Swiper, SwiperSlide } from 'swiper/react';
import { Navigation, Pagination, Autoplay } from 'swiper/modules';

import 'peekbox/style.css';
import 'plyr/dist/plyr.css';
import 'swiper/css';
import 'swiper/css/autoplay';
import 'swiper/css/navigation';
import 'swiper/css/pagination';

import BlurImage from './BlurImage';
import { httpUrl } from '../../utils/httpUrl';
import { toText, withPhotoTexts } from '../../utils/photoTexts';
import { searchIcons, micIcon } from '../../utils/icons';
import { lightboxTexts, playerTexts } from '../../utils/libraryTexts';

// Browser Speech Recognition constructor (Chrome/Edge/Safari ship it prefixed).
// Resolved once at module load; null where the browser has no support.
const SpeechRecognition =
	typeof window !== 'undefined'
		? window.SpeechRecognition || window.webkitSpeechRecognition
		: null;

// Play triangle shown over video thumbnails.
const playIcon = (
	<svg viewBox="0 0 24 24" width="48" height="48" aria-hidden="true">
		<circle cx="12" cy="12" r="12" fill="rgba(0,0,0,0.55)" />
		<path d="M9.5 7.5v9l7-4.5-7-4.5z" fill="#fff" />
	</svg>
);

// The Column Gap for Swiper, which takes pixels or a percentage: "30px" is 30, "3%" stays, 1em is 16 pixels.
const swiperGap = (gap) => {
	const number = parseFloat(gap) || 0;
	if (/%$/.test(gap)) {
		return `${number}%`;
	}
	return Math.round(/em$/.test(gap) ? number * 16 : number);
};

/**
 * Shared gallery rendered in BOTH the editor preview and the frontend.
 *
 * @param {Object}  props.attributes Block attributes.
 * @param {string}  props.cId        Stable client id used to scope styles + group the lightbox.
 * @param {boolean} props.isBackend  True when rendered inside the block editor iframe.
 * @param {Function} [props.setAttributes] Block attribute setter (editor only) — lets
 *                                         empty states offer a recovery action.
 */
const Gallery = ({ attributes, cId, isBackend = false, setAttributes }) => {
	const {
		selectedPhotos: savedPhotos = [],
		columns = {},
		columnGap,
		rowGap,
		coverImage = {},
		focalPoint: globalFocalPoint,
		mediaType = 'all_media',
		layout = 'grid',
		hoverEffect = 'none',
		carousel = {},
		caption = {},
		lightbox = {},
		video = {},
		paginationType = 'load_more',
		perPage = 9,
		loadMoreText = 'Load More',
		showSearch = false,
		searchPlaceholder = '',
		searchAlign = 'left',
		searchIcon,
		searchStyle = 'classic',
		showVoiceSearch = true,
		searchAutocomplete = false,
		searchHighlight = false,
		searchResultCount = false,
		searchChips = false,
		kenBurns = false,
		kenBurnsSpeed = 12,
		metaOverlay = false,
		showSort = false,
		previewLimit = 0,
		showCountBadge = false,
		deepLink = false,
		lightboxShare = false,
	} = attributes;
	// Hand-written markup may hold anything in the list; only photos are used.
	const selectedPhotos = useMemo(() => withPhotoTexts(savedPhotos).filter((photo) => photo && 'object' === typeof photo), [savedPhotos]);
	const [sortOrder, setSortOrder] = useState('default');
	const [showAll, setShowAll] = useState(false);
	const [searchQuery, setSearchQuery] = useState('');
	const [isSearchExpanded, setIsSearchExpanded] = useState(false);
	const [isListening, setIsListening] = useState(false);
	const [showSuggestions, setShowSuggestions] = useState(false);
	const [activeSuggestion, setActiveSuggestion] = useState(-1);
	const [activeYear, setActiveYear] = useState(null);
	const searchInputRef = useRef(null);
	const recognitionRef = useRef(null);

	// Voice search is offered only when the block enables it AND the browser
	// exposes the Web Speech API. In the editor we skip it — recognition would
	// pop a live mic-permission prompt while the author is just configuring.
	const voiceEnabled = showVoiceSearch && !!SpeechRecognition && !isBackend;

	// Start / stop dictation. Recognition writes the transcript straight into
	// the search query, so results filter as soon as the user stops speaking.
	const toggleVoiceSearch = () => {
		if (!SpeechRecognition) {
			return;
		}
		// Already listening — stop and let the `end` handler reset state.
		if (recognitionRef.current) {
			recognitionRef.current.stop();
			return;
		}

		const recognition = new SpeechRecognition();
		recognition.lang = document.documentElement.lang || 'en-US';
		recognition.interimResults = true;
		recognition.continuous = false;
		recognition.maxAlternatives = 1;

		recognition.onresult = (event) => {
			const transcript = Array.from(event.results)
				.map((result) => result[0].transcript)
				.join('')
				.trim();
			setSearchQuery(transcript);
			if ('expandable' === searchStyle) {
				setIsSearchExpanded(true);
			}
		};
		recognition.onerror = () => {
			setIsListening(false);
			recognitionRef.current = null;
		};
		recognition.onend = () => {
			setIsListening(false);
			recognitionRef.current = null;
		};

		try {
			recognition.start();
			recognitionRef.current = recognition;
			setIsListening(true);
		} catch (e) {
			// start() throws if called while already active — ignore.
			setIsListening(false);
			recognitionRef.current = null;
		}
	};
	const searchIconRender = Object.prototype.hasOwnProperty.call(searchIcons, searchIcon) ? searchIcons[searchIcon] : searchIcons['search-1'];
	const wrapRef = useRef();
	const prevRef = useRef();
	const nextRef = useRef();
	// Caches the "random" sort order so it is reshuffled only when the photo set
	// changes — never on unrelated re-renders (e.g. changing a setting in the
	// editor), which otherwise reshuffled the gallery on every render.
	const randomOrderRef = useRef({ sig: '', order: [] });
	const isCarousel = 'carousel' === layout;
	const isMemories = 'memories' === layout;

	// Lightbox grouping key — scopes the lightbox to this block instance so
	// multiple galleries on a page don't merge into one gallery.
	const group = `bpgpb-${cId || ''}`;
	// Escaped, because a quote in a saved ID would make the selector invalid and stop the click handler.
	const triggerSelector = `[data-bpgpb-lightbox="${CSS.escape(group)}"]`;

	// A key for each photo: its ID, or its ID and position when the same photo was added twice.
	const photoKeys = new Map();
	const usedKeys = new Set();
	selectedPhotos.forEach((photo, index) => {
		const key = photo.id && !usedKeys.has(photo.id) ? photo.id : `${photo.id || 'photo'}-${index}`;
		usedKeys.add(key);
		photoKeys.set(photo, key);
	});
	const photoKey = (photo) => photoKeys.get(photo);

	// The photo links in the order of the gallery. A looping carousel moves its slides around in the page.
	const triggersOf = (root) => Array.from(root.querySelectorAll(triggerSelector))
		.filter((a) => !a.closest('.swiper-slide-duplicate'))
		.map((a, index) => ({ a, order: Number(a.closest('[data-swiper-slide-index]')?.dataset.swiperSlideIndex ?? index) }))
		.sort((one, two) => one.order - two.order)
		.map(({ a }) => a);

	// Filter the imported media by the chosen Media Type (items without an
	// explicit type were imported before video support, so treat them as images).
	const visiblePhotos = selectedPhotos.filter((photo) => {
		if ('photo' === mediaType) {
			return 'video' !== photo.type;
		}
		if ('video' === mediaType) {
			return 'video' === photo.type;
		}
		return true;
	});

	// A photo's four-digit year (number) or null when it has no valid date.
	const photoYear = (photo) => {
		if (!photo.date) return null;
		const d = new Date(photo.date);
		return Number.isNaN(d.getTime()) ? null : d.getFullYear();
	};

	// Year chips (descending) built from the dates present in the gallery.
	const yearChips = showSearch && searchChips
		? [...new Set(visiblePhotos.map(photoYear).filter((y) => y !== null))].sort((a, b) => b - a)
		: [];

	// Apply the active year chip before the text search runs, so the two filters
	// compose (e.g. "beach" photos from 2024 only).
	const chipFilteredPhotos =
		showSearch && searchChips && activeYear
			? visiblePhotos.filter((photo) => photoYear(photo) === activeYear)
			: visiblePhotos;

	const searchedPhotos = (() => {
		if (!showSearch || !searchQuery.trim()) {
			return chipFilteredPhotos;
		}
		const query = searchQuery.toLowerCase().trim();
		// Strip commas so a selected date suggestion like "Oct 5, 2024" matches
		// the comma-free date tokens below.
		const queryWords = query.replace(/,/g, '').split(/\s+/);

		return chipFilteredPhotos.filter((photo) => {
			// Title match (substring).
			const titleMatch = photo.title && photo.title.toLowerCase().includes(query);

			// Alt text match (substring).
			const altMatch = photo.alt && photo.alt.toLowerCase().includes(query);

			// Date match — word-level so "Oct" and "October" match but "octob" does not.
			let dateMatch = false;
			if (photo.date) {
				const d = new Date(photo.date);
				if (!Number.isNaN(d.getTime())) {
					// Build a set of individual date-word tokens from multiple representations.
					const short = d.toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' });
					const long = d.toLocaleDateString(undefined, { year: 'numeric', month: 'long', day: 'numeric' });
					const dateTokens = [...new Set(
						`${short} ${long}`.toLowerCase().replace(/[,]/g, '').split(/\s+/)
					)];
					// Every word the user typed must exactly equal a date token.
					dateMatch = queryWords.every((qw) => dateTokens.some((dt) => dt === qw));
				}
			}

			return titleMatch || dateMatch || altMatch;
		});
	})();

	// Frontend sort dropdown (Newest / Oldest / Random). 'default' keeps the
	// author's order. Random is reshuffled only when the order changes.
	const sortedPhotos = (() => {
		if (!showSort || 'default' === sortOrder) {
			return searchedPhotos;
		}
		const arr = [...searchedPhotos];
		if ('newest' === sortOrder) {
			arr.sort((a, b) => new Date(b.date || 0) - new Date(a.date || 0));
		} else if ('oldest' === sortOrder) {
			arr.sort((a, b) => new Date(a.date || 0) - new Date(b.date || 0));
		} else if ('random' === sortOrder) {
			// Reshuffle only when the photo set actually changes (its id list) — not
			// on every render — so unrelated setting changes don't reorder the grid.
			const sig = searchedPhotos.map(photoKey).join(',');
			if (randomOrderRef.current.sig !== sig) {
				const ids = searchedPhotos.map(photoKey);
				for (let i = ids.length - 1; i > 0; i--) {
					const j = Math.floor(Math.random() * (i + 1));
					[ids[i], ids[j]] = [ids[j], ids[i]];
				}
				randomOrderRef.current = { sig, order: ids };
			}
			const byId = new Map(searchedPhotos.map((p) => [photoKey(p), p]));
			return randomOrderRef.current.order.map((id) => byId.get(id)).filter(Boolean);
		}
		return arr;
	})();

	const per = Math.max(1, parseInt(perPage, 10) || 9);
	const [visibleCount, setVisibleCount] = useState(per);
	const [page, setPage] = useState(1);

	// Reset paging whenever the set, search query, or the paging config changes.
	useEffect(() => {
		setVisibleCount(per);
		setPage(1);
	}, [per, paginationType, mediaType, selectedPhotos.length, searchQuery, activeYear]);

	// Abort any in-flight dictation if the gallery unmounts mid-listen.
	useEffect(() => {
		return () => {
			if (recognitionRef.current) {
				try {
					recognitionRef.current.abort();
				} catch (e) {
					/* already gone */
				}
				recognitionRef.current = null;
			}
		};
	}, []);

	// Attach the PeekBox lightbox with a capture-phase click handler on the
	// wrapper, opening the lightbox imperatively from an explicit item list.
	// This works identically in the frontend and inside the editor iframe,
	// handles items added by Load More / page changes without re-binding, and
	// lets us render videos through Plyr — Google Photos video URLs have no .mp4
	// extension, so the lightbox can't auto-detect them as video.
	useEffect(() => {
		if (!wrapRef.current) {
			return undefined;
		}

		const root = wrapRef.current;

		// Plyr instances created for the currently open lightbox, so we can
		// pause on slide change and tear them down when the lightbox closes.
		const players = [];
		const destroyPlayers = () => {
			players.forEach(({ player }) => {
				try {
					player.destroy();
				} catch (e) {
					/* already gone */
				}
			});
			players.length = 0;
		};

		// Escape a value before it is interpolated into a raw HTML attribute.
		// buildItem() feeds this markup to the lightbox as `type: 'html'`, so an
		// unescaped src/poster (both derived from author-controlled block
		// attributes) could break out of the attribute and inject markup —
		// stored XSS. Encoding &, ", <, > closes that off.
		const escAttr = (val) =>
			String(val ?? '')
				.replace(/&/g, '&amp;')
				.replace(/"/g, '&quot;')
				.replace(/</g, '&lt;')
				.replace(/>/g, '&gt;');

		// Markup for a video slide. Autoplay requires the video to be muted,
		// so force muted whenever autoplay is on.
		const videoHtml = (a) => {
			const src = escAttr(a.getAttribute('href'));
			const poster = escAttr(a.getAttribute('data-poster') || '');
			const muted = video.muted || video.autoplay ? ' muted' : '';
			const loop = video.loop ? ' loop' : '';
			const fit = false === video.fitToWindow ? '' : ' bpgpb-plyr-wrap--fit';
			return (
				`<div class="bpgpb-plyr-wrap${fit}"><video class="bpgpb-plyr" playsinline controls preload="metadata"${muted}${loop}` +
				`${poster ? ` poster="${poster}"` : ''}>` +
				`<source src="${src}" type="video/mp4" /></video></div>`
			);
		};

		const buildItem = (a) => {
			// The lightbox renders the caption as HTML, so escape it — the text
			// originates from author-controlled block attributes (photo title/date).
			const caption = false === lightbox.caption ? '' : escAttr(a.getAttribute('data-caption') || '');
			const href = a.getAttribute('href') || '';
			const img = a.querySelector('img');
			const thumb = a.getAttribute('data-poster') || img?.currentSrc || img?.getAttribute('src') || undefined;
			// `download` powers the toolbar download button.
			// data-poster is only set on videos (Memories items lack the is-video class).
			if (a.classList.contains('is-video') || a.hasAttribute('data-poster')) {
				return { type: 'html', html: videoHtml(a), caption, download: href, thumb };
			}
			return { type: 'image', src: href, caption, download: href, thumb, alt: img?.getAttribute('alt') || '' };
		};

		// Autoplay is driven by playCurrent(), so preloaded neighbour slides stay silent.
		const assetsUrl = window.bpgpbAssetsUrl;
		const plyrOptions = {
			// Local icons and blank video: Plyr's defaults load them from cdn.plyr.io.
			...(assetsUrl
				? { iconUrl: `${assetsUrl}plyr/plyr.svg`, blankVideo: `${assetsUrl}plyr/blank.mp4` }
				: { loadSprite: false, blankVideo: '' }),
			i18n: playerTexts(),
			autoplay: false,
			muted: !!video.muted || !!video.autoplay,
			loop: { active: !!video.loop },
			// The volume is not kept in the visitor's browser: a video starts as the author set it.
			storage: { enabled: false },
			controls:
				false === video.controls
					// Without autoplay, the big play button stays: a touch screen could not start the video otherwise.
					? (video.autoplay ? [] : ['play-large'])
					: ['play-large', 'play', 'progress', 'current-time', 'mute', 'volume', 'fullscreen'],
		};

		// The photo IDs of the open lightbox, in slide order.
		let slideIds = [];

		// The page address with ?photo=ID&bpgpb=gallery. The ID finds the photo on every page, in every sort order and
		// after a search, and only the named gallery opens. A photo without an ID is named by its position, as before.
		const photoUrl = (index) => {
			const url = new URL(window.location.href);
			if (slideIds[index] && cId) {
				url.searchParams.set('photo', slideIds[index]);
				url.searchParams.set('bpgpb', String(cId));
			} else {
				url.searchParams.set('photo', String(index + 1));
				url.searchParams.delete('bpgpb');
			}
			return url;
		};

		// Deep-link: reflect the open photo in the URL so the link can be shared
		// and reopens that photo. No-op unless the option is on.
		const setPhotoParam = (index) => {
			if (!deepLink) return;
			try {
				window.history.replaceState(null, '', photoUrl(index));
			} catch (e) {
				/* ignore */
			}
		};
		const clearPhotoParam = () => {
			if (!deepLink) return;
			try {
				const url = new URL(window.location.href);
				url.searchParams.delete('photo');
				url.searchParams.delete('bpgpb');
				window.history.replaceState(null, '', url);
			} catch (e) {
				/* ignore */
			}
		};

		// Current slide index (0-based), kept in sync so the share buttons can
		// target the exact open photo even when deep-link URL sync is off.
		let currentSlideIndex = 0;

		// Build the shareable URL for the current photo — always names the photo,
		// so a shared/copied link reopens it.
		const shareUrl = () => {
			try {
				return photoUrl(currentSlideIndex).href;
			} catch (e) {
				return window.location.href;
			}
		};

		// Copy to clipboard with a fallback for non-secure contexts — the async
		// Clipboard API is unavailable on plain http:// sites (e.g. *.local).
		const execCopy = (text) => {
			try {
				const ta = document.createElement('textarea');
				ta.value = text;
				ta.setAttribute('readonly', '');
				ta.style.position = 'fixed';
				ta.style.top = '-9999px';
				document.body.appendChild(ta);
				ta.select();
				document.execCommand('copy');
				document.body.removeChild(ta);
			} catch (e) {
				/* ignore */
			}
		};
		const copyLink = (text) => {
			if (navigator.clipboard?.writeText) {
				navigator.clipboard.writeText(text).catch(() => execCopy(text));
			} else {
				execCopy(text);
			}
		};

		// Browsers ignore the `download` attribute for a file on another host (photos of a shared album) and would leave
		// the page. Save a copy instead; if the host does not allow that, open the photo in a new tab.
		const saveForeign = (e) => {
			const link = e.currentTarget;
			if (!link.href || new URL(link.href).origin === window.location.origin) {
				return;
			}
			e.preventDefault();
			const { href } = link;
			window.fetch(href, { credentials: 'omit' })
				.then((response) => (response.ok ? response.blob() : Promise.reject()))
				.then((blob) => {
					const copy = document.createElement('a');
					copy.href = URL.createObjectURL(blob);
					copy.download = `photo.${(blob.type.split('/')[1] || 'jpg').replace('jpeg', 'jpg').replace(/\W.*$/, '')}`;
					copy.click();
					setTimeout(() => URL.revokeObjectURL(copy.href), 60000);
				})
				.catch(() => window.open(href, '_blank', 'noopener,noreferrer'));
		};
		const watchDownload = (viewer) => {
			const link = viewer.controls?.get?.('download');
			if (link && !link.dataset.bpgpb) {
				link.dataset.bpgpb = '1';
				link.addEventListener('click', saveForeign);
			}
		};

		// Play only the video on the open slide (when autoplay is on), pause the
		// rest, and keep the deep-link / share index on that slide.
		const syncCurrent = (viewer) => {
			const current = viewer.current;
			players.forEach(({ el, player }) => {
				try {
					if (current?.el?.contains(el)) {
						if (video.autoplay) {
							player.play()?.catch?.(() => {});
						}
					} else {
						player.pause();
					}
				} catch (e) {
					/* not ready */
				}
			});
			currentSlideIndex = viewer.index ?? 0;
			setPhotoParam(currentSlideIndex);
			watchDownload(viewer);
		};

		const options = {
			// Scopes our CSS overrides to this plugin's lightbox only.
			className: 'bpgpb-lightbox',
			labels: lightboxTexts(),
			imageClick: 'zoom',
			// Videos are started by syncCurrent() (only when the Autoplay option is on).
			autoplay: false,
			// Thumbnails bar along the bottom of the lightbox.
			thumbnails: false === lightbox.thumbs ? false : { style: 'strip', open: true, minItems: 2 },
			// Slideshow autoplay (off by default; interval in ms between slides).
			slideshow: { interval: lightbox.slideshowSpeed || 3000, autostart: !!lightbox.slideshow },
			on: {
				// Enhance each video slide with Plyr once its markup is in the lightbox.
				// load also fires for preloaded neighbours, so only the current slide plays.
				load: (viewer, item) => {
					const el = item?.el?.querySelector?.('video.bpgpb-plyr');
					if (!el || players.some((p) => p.el === el)) {
						return;
					}
					players.push({ el, player: new Plyr(el, plyrOptions) });
					// Slideshow: hold while the video plays, move on once it ends
					// (a looping video never ends, so the slideshow keeps running then).
					if (!video.loop) {
						let held = false;
						el.addEventListener('timeupdate', () => {
							if (!el.paused && viewer.isPlaying) {
								held = true;
								viewer.stopSlideshow();
							}
						});
						el.addEventListener('ended', () => {
							if (held) {
								held = false;
								viewer.startSlideshow();
								viewer.next();
							}
						});
					}
					if (viewer.current === item) {
						syncCurrent(viewer);
					}
				},
				// Pause the other players and update the deep link on every slide change.
				change: (viewer) => {
					syncCurrent(viewer);
				},
				destroy: () => {
					destroyPlayers();
					clearPhotoParam();
				},
			},
		};

		// Social share toolbar buttons (share the current page URL, which carries
		// the ?photo=N deep-link when that option is enabled).
		const shareIcon = (path) =>
			`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="20" height="20" fill="currentColor">${path}</svg>`;
		const shareButtons = {
			bpgpbFb: {
				label: 'Facebook',
				icon: shareIcon('<path d="M13 22v-8h2.7l.4-3H13V9c0-.9.2-1.5 1.5-1.5H16V4.9c-.3 0-1.2-.1-2.2-.1-2.2 0-3.8 1.4-3.8 3.9V11H7.5v3H10v8h3z"/>'),
				onClick: () => window.open(`https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(shareUrl())}`, '_blank', 'noopener,noreferrer'),
			},
			bpgpbX: {
				label: 'X',
				icon: shareIcon('<path d="M17.5 3h2.9l-6.4 7.3L21.7 21h-5.9l-4.6-6-5.3 6H3l6.8-7.8L2.6 3h6l4.2 5.5L17.5 3zm-1 16h1.6L8.1 4.7H6.4L16.5 19z"/>'),
				onClick: () => window.open(`https://x.com/intent/tweet?url=${encodeURIComponent(shareUrl())}`, '_blank', 'noopener,noreferrer'),
			},
			bpgpbPin: {
				label: 'Pinterest',
				icon: shareIcon('<path d="M12 2C6.5 2 3 5.6 3 9.9c0 2.6 1 4.9 3.2 5.8.3.1.6 0 .7-.4l.3-1c.1-.3 0-.5-.2-.7-.5-.6-.8-1.4-.8-2.5 0-3 2.3-5.7 5.9-5.7 3.2 0 5 2 5 4.6 0 3.5-1.5 6.4-3.8 6.4-1.3 0-2.2-1-1.9-2.3.3-1.5 1-3 1-4.1 0-.9-.5-1.7-1.6-1.7-1.3 0-2.3 1.3-2.3 3.1 0 1.1.4 1.9.4 1.9l-1.5 6.3c-.4 1.8-.1 4.1 0 4.3 0 .1.2.2.3.1.1-.1 1.7-2.1 2.2-4.1l.8-3.2c.4.8 1.6 1.5 2.9 1.5 3.8 0 6.4-3.5 6.4-8.1C21 5.2 17.3 2 12 2z"/>'),
				onClick: () => window.open(`https://pinterest.com/pin/create/button/?url=${encodeURIComponent(shareUrl())}`, '_blank', 'noopener,noreferrer'),
			},
			bpgpbCopy: {
				label: __('Copy link', 'embed-google-photos'),
				icon: shareIcon('<path d="M10.6 13.4a1 1 0 0 0 1.4 0l4-4a2.8 2.8 0 0 0-4-4l-1 1a1 1 0 0 0 1.4 1.4l1-1a.8.8 0 1 1 1.2 1.2l-4 4a1 1 0 0 0 0 1.4zM13.4 10.6a1 1 0 0 0-1.4 0l-4 4a2.8 2.8 0 0 0 4 4l1-1a1 1 0 1 0-1.4-1.4l-1 1a.8.8 0 0 1-1.2-1.2l4-4a1 1 0 0 0 0-1.4z"/>'),
				onClick: () => copyLink(shareUrl()),
			},
		};

		// Toolbar: zoom, slideshow, full screen, thumbnails and close, plus the
		// share and download buttons when those options are on.
		const end = [];
		if (lightboxShare) {
			end.push('bpgpbFb', 'bpgpbX', 'bpgpbPin', 'bpgpbCopy');
		}
		if (lightbox.download) {
			end.push('download');
		}
		end.push('zoomIn', 'zoomOut', 'slideshow', 'fullscreen');
		if (false !== lightbox.thumbs) {
			end.push('thumbnails');
		}
		end.push('close');
		options.toolbar = { start: ['counter'], center: [], end };
		if (lightboxShare) {
			options.buttons = shareButtons;
		}

		const onClick = (e) => {
			const anchor = e.target.closest(triggerSelector);
			if (!anchor || !root.contains(anchor) || anchor.closest('.swiper-slide-duplicate')) {
				return;
			}

			e.preventDefault();
			e.stopPropagation();

			// Build the slide list from every gallery anchor (skipping carousel
			// loop clones), then open the clicked one.
			const anchors = triggersOf(root);

			const items = anchors.map(buildItem);
			slideIds = anchors.map((a) => a.getAttribute('data-photo') || '');
			const index = anchors.indexOf(anchor);

			// Overrides for Memories layout to look and behave like Google Photos Stories
			const activeOptions = { ...options };
			if (isMemories) {
				// Slideshow follows the "Slideshow Autoplay" setting; the toolbar ▶ still starts it.
				activeOptions.className = 'bpgpb-lightbox bpgpb-lightbox--memories';
				activeOptions.thumbnails = false; // Hide thumbnails for story view
				activeOptions.toolbar = { start: [], center: [], end: ['slideshow', 'close'] };
			}

			Peekbox.open(items, { ...activeOptions, start: index < 0 ? 0 : index, trigger: anchor });
		};

		root.addEventListener('click', onClick, true);
		return () => {
			root.removeEventListener('click', onClick, true);
			destroyPlayers();
		};
	}, [
		selectedPhotos,
		mediaType,
		isCarousel,
		isMemories,
		triggerSelector,
		lightbox.caption,
		lightbox.thumbs,
		lightbox.download,
		lightbox.slideshow,
		lightbox.slideshowSpeed,
		video.autoplay,
		video.muted,
		video.loop,
		video.controls,
		video.fitToWindow,
		deepLink,
		lightboxShare,
	]);

	// Deep-link opener: if the URL names a photo, open it once the gallery has
	// rendered (reuses the click handler bound above). Active when deep-linking
	// OR social share is on, since shared links name the photo. Links made by
	// earlier versions carry a position (?photo=N) and no gallery.
	useEffect(() => {
		if ((!deepLink && !lightboxShare) || isBackend || !wrapRef.current) {
			return undefined;
		}
		const params = new URLSearchParams(window.location.search);
		const wanted = params.get('photo');
		const gallery = params.get('bpgpb');
		// A second gallery with the same saved ID is drawn as "<ID>-2" (src/view.js); links made before that name only the ID.
		if (!wanted || (gallery && gallery !== String(cId) && gallery !== String(cId).replace(/-\d+$/, ''))) {
			return undefined;
		}
		const index = gallery ? sortedPhotos.findIndex((photo) => String(photo.id) === wanted) : parseInt(wanted, 10) - 1;
		const id = String(sortedPhotos[index]?.id || '');
		if (!sortedPhotos[index]) {
			return undefined;
		}
		// Show the page that holds the photo first.
		if (index >= (parseInt(previewLimit, 10) || Infinity)) {
			setShowAll(true);
		}
		setVisibleCount((count) => Math.max(count, Math.ceil((index + 1) / per) * per));
		setPage(Math.floor(index / per) + 1);
		const timer = setTimeout(() => {
			// A link without a gallery name fits every gallery on the page: only the first one opens.
			if (!wrapRef.current || document.querySelector('dialog.bpgpb-lightbox[open]')) return;
			const anchors = triggersOf(wrapRef.current);
			const target = id ? anchors.find((a) => a.getAttribute('data-photo') === id) : anchors[index];
			if (target) {
				target.click();
			}
		}, 400);
		return () => clearTimeout(timer);
	}, [deepLink, lightboxShare, triggerSelector, isBackend]);

	if (!visiblePhotos.length) {
		// The user picked a specific Media Type but nothing in the gallery
		// matches it — show a friendly notice card instead of an empty block.
		if (selectedPhotos.length && 'all_media' !== mediaType) {
			const typeLabel =
				'video' === mediaType
					? __('videos', 'embed-google-photos')
					: __('photos', 'embed-google-photos');

			return (
				<div className="bpgpb-gallery-inner" id={`bpgpb-${cId}`}>
					<div className="bpgpb-empty-notice">
						<span className="bpgpb-empty-notice__icon" aria-hidden="true">
							{'video' === mediaType ? '🎬' : '🖼️'}
						</span>
						<p className="bpgpb-empty-notice__text">
							{
								/* translators: %s: media type (photos / videos) */
								sprintf(__('No %s found in this gallery.', 'embed-google-photos'), typeLabel)
							}
						</p>
						{isBackend && setAttributes && (
							<button
								type="button"
								className="bpgpb-empty-notice__reset"
								onClick={() => setAttributes({ mediaType: 'all_media' })}
							>
								{__('Show all media', 'embed-google-photos')}
							</button>
						)}
					</div>
				</div>
			);
		}

		return null;
	}

	// Convert a "16:9" style ratio into a CSS aspect-ratio value ("16 / 9").
	const ratio = (toText(coverImage.ratio) || '1:1').replace(':', ' / ');

	const wrapStyle = {
		'--bpgpb-cols': columns.desktop ?? 3,
		'--bpgpb-cols-tablet': columns.tablet ?? 2,
		'--bpgpb-cols-mobile': columns.mobile ?? 1,
		'--bpgpb-col-gap': columnGap || '30px',
		'--bpgpb-row-gap': rowGap || '40px',
		'--bpgpb-ratio': ratio,
		'--bpgpb-kb-speed': `${Math.max(2, parseInt(kenBurnsSpeed, 10) || 12)}s`,
	};

	// Tell the browser roughly how wide each image renders so it can pick the
	// right srcset candidate. Each image spans about (100% / column-count) of the
	// viewport at each breakpoint (matches the CSS grid + carousel breakpoints).
	const colsD = columns.desktop ?? 3;
	const colsT = columns.tablet ?? 2;
	const colsM = columns.mobile ?? 1;
	const sizesAttr =
		`(max-width: 576px) ${Math.round(100 / colsM)}vw, ` +
		`(max-width: 768px) ${Math.round(100 / colsT)}vw, ` +
		`${Math.round(100 / colsD)}vw`;

	// Caption text for a photo, based on the chosen source.
	const captionText = (photo) => {
		if ('date' === caption.source && photo.date) {
			const d = new Date(photo.date);
			return Number.isNaN(d.getTime())
				? ''
				: d.toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' });
		}
		return photo.title || '';
	};

	// Alt text: the photo's own, else its title, else the label shown or its position, so every link has a name.
	const altText = (photo, label = '') => photo.alt || photo.title || label || sprintf(
		'video' === photo.type
			/* translators: %d: Position of the video in the gallery. */
			? __('Video %d', 'embed-google-photos')
			/* translators: %d: Position of the photo in the gallery. */
			: __('Photo %d', 'embed-google-photos'),
		selectedPhotos.indexOf(photo) + 1
	);

	// Wrap the part of `text` that matches the active search query in a <mark>
	// so visitors see why a result matched. Returns the plain string untouched
	// when search is off, the query is empty, or nothing matches.
	const highlight = (text) => {
		const q = searchQuery.trim();
		if (!showSearch || !searchHighlight || !q || !text) {
			return text;
		}
		const escaped = q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
		const parts = String(text).split(new RegExp(`(${escaped})`, 'ig'));
		if (parts.length < 2) {
			return text;
		}
		const lowerQ = q.toLowerCase();
		return parts.map((part, i) =>
			part.toLowerCase() === lowerQ
				? <mark key={i} className="bpgpb-search-hl">{part}</mark>
				: part
		);
	};

	// Date + dimensions string for the optional hover meta overlay. Skip the date
	// when the caption is already showing it, so it never appears twice.
	const metaText = (photo) => {
		const parts = [];
		const captionShowsDate = caption.show && 'date' === caption.source;
		if (photo.date && !captionShowsDate) {
			const d = new Date(photo.date);
			if (!Number.isNaN(d.getTime())) {
				parts.push(d.toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' }));
			}
		}
		if (photo.width && photo.height) {
			parts.push(`${photo.width} × ${photo.height}`);
		}
		return parts.join('  •  ');
	};

	// A single gallery item (used by every layout).
	const renderItem = (photo, index) => {
		const isVideo = photo.type === 'video';
		const media = photo.url || photo.thumb; // mp4 for video, image for photo
		const poster = photo.thumb || photo.url; // thumbnail / poster

		if (!media) {
			return null;
		}

		const text = caption.show ? captionText(photo) : '';
		const overlay = 'overlay' === caption.position;

		const meta = metaOverlay ? metaText(photo) : '';

		const itemClass = [
			'bpgpb-item',
			isVideo ? 'is-video' : '',
			text && !overlay ? 'has-caption-below' : '',
			hoverEffect && 'none' !== hoverEffect ? `bpgpb-hover--${hoverEffect}` : '',
			meta ? 'bpgpb-has-meta' : '',
		].filter(Boolean).join(' ');

		const inner = (
			<>
				<span className="bpgpb-item__media">
					<BlurImage
						src={poster}
						alt={altText(photo, text)}
						placeholder={photo.placeholder}
						srcSet={photo.srcset}
						sizes={sizesAttr}
						width={photo.width}
						height={photo.height}
						isBackend={isBackend}
						focalPoint={photo.focalPoint || globalFocalPoint}
					/>
					{isVideo && <span className="bpgpb-play">{playIcon}</span>}
					{meta && <span className="bpgpb-meta">{meta}</span>}
					{text && overlay && (
						<span className="bpgpb-caption bpgpb-caption--overlay">{highlight(text)}</span>
					)}
				</span>
				{text && !overlay && (
					<span className="bpgpb-caption bpgpb-caption--below">{highlight(text)}</span>
				)}
			</>
		);

		// The lightbox reads the trigger's data-caption for its caption.
		const lbCaption = false === lightbox.caption ? undefined : (captionText(photo) || undefined);

		return (
			<a
				className={itemClass}
				key={photoKey(photo)}
				href={httpUrl(media)}
				data-bpgpb-lightbox={group}
				data-photo={photo.id || undefined}
				data-caption={lbCaption}
				data-poster={isVideo ? httpUrl(poster) : undefined}
			>
				{inner}
			</a>
		);
	};

	const renderMemoryItem = (photo, index) => {
		const isVideo = photo.type === 'video';
		const media = photo.url || photo.thumb;
		const poster = photo.thumb || photo.url;

		if (!media) {
			return null;
		}

		const labelText = caption.show
			? (captionText(photo) || sprintf(
				/* translators: %d: Position of the photo in the Memories layout. */
				__('Memory %d', 'embed-google-photos'),
				index + 1
			))
			: '';

		const lbCaption = false === lightbox.caption ? undefined : (captionText(photo) || undefined);

		const itemClass = [
			'bpgpb-memory-item',
			hoverEffect && 'none' !== hoverEffect ? `bpgpb-hover--${hoverEffect}` : '',
		].filter(Boolean).join(' ');

		return (
			<a
				className={itemClass}
				key={photoKey(photo)}
				href={httpUrl(media)}
				data-bpgpb-lightbox={group}
				data-photo={photo.id || undefined}
				data-caption={lbCaption}
				data-poster={isVideo ? httpUrl(poster) : undefined}
			>
				<div className="bpgpb-memory-circle">
					<div className="bpgpb-memory-circle-inner">
						<BlurImage
							src={poster}
							alt={altText(photo, labelText)}
							placeholder={photo.placeholder}
							srcSet={photo.srcset}
							sizes="80px"
							width={photo.width}
							height={photo.height}
							isBackend={isBackend}
							focalPoint={photo.focalPoint || globalFocalPoint}
						/>
					</div>
					{isVideo && <span className="bpgpb-memory-play-badge">▶</span>}
				</div>
				{labelText && <span className="bpgpb-memory-label bpgpb-caption">{highlight(labelText)}</span>}
			</a>
		);
	};

	const renderSearchBar = () => {
		if (!showSearch) return null;
		const isExpandable = searchStyle === 'expandable';
		const isExpanded = !isExpandable || isSearchExpanded || searchQuery;

		// Autocomplete: unique photo titles AND formatted dates that contain what
		// the user typed (so "Oct" or "2024" suggests matching dates too). Capped
		// at 6, skips a value that exactly equals the query, empty when blank.
		const suggestions = (() => {
			if (!searchAutocomplete) return [];
			const q = searchQuery.toLowerCase().trim();
			if (!q) return [];
			const seen = new Set();
			const out = [];
			const addCandidate = (value) => {
				const text = (value || '').trim();
				if (!text) return;
				const key = text.toLowerCase();
				if (key === q || seen.has(key)) return;
				if (key.includes(q)) {
					seen.add(key);
					out.push(text);
				}
			};
			for (const photo of visiblePhotos) {
				addCandidate(photo.title);
				if (photo.date) {
					const d = new Date(photo.date);
					if (!Number.isNaN(d.getTime())) {
						addCandidate(d.toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' }));
					}
				}
				if (out.length >= 6) break;
			}
			return out.slice(0, 6);
		})();

		const suggestionsOpen = showSuggestions && suggestions.length > 0;
		const suggestionsId = `bpgpb-search-list-${cId || ''}`;

		const selectSuggestion = (text) => {
			setSearchQuery(text);
			setShowSuggestions(false);
			setActiveSuggestion(-1);
			if (searchInputRef.current) {
				searchInputRef.current.focus();
			}
		};

		const onSearchKeyDown = (e) => {
			if (!suggestionsOpen) return;
			if ('ArrowDown' === e.key) {
				e.preventDefault();
				setActiveSuggestion((i) => (i + 1) % suggestions.length);
			} else if ('ArrowUp' === e.key) {
				e.preventDefault();
				setActiveSuggestion((i) => (i <= 0 ? suggestions.length - 1 : i - 1));
			} else if ('Enter' === e.key && activeSuggestion >= 0) {
				e.preventDefault();
				selectSuggestion(suggestions[activeSuggestion]);
			} else if ('Escape' === e.key) {
				setShowSuggestions(false);
				setActiveSuggestion(-1);
			}
		};

		return (
			<div
				className={`bpgpb-search-container bpgpb-search-align--${searchAlign} bpgpb-search-style--${searchStyle || 'classic'}`}
				// An empty bar closes when the focus leaves it, not when it moves on to the microphone or a year.
				onBlur={(e) => {
					if (isExpandable && !searchQuery && !activeYear && !e.currentTarget.contains(e.relatedTarget)) {
						setIsSearchExpanded(false);
					}
				}}
			>
				<div className={`bpgpb-search-input-wrap ${isExpanded ? 'is-expanded' : ''}`}>
					<span 
						className="bpgpb-search-icon"
						onMouseDown={(e) => {
							if (isExpandable) {
								e.preventDefault();
							}
						}}
						onClick={() => {
							if (isExpandable) {
								if (isSearchExpanded) {
									setIsSearchExpanded(false);
									setSearchQuery('');
								} else {
									setIsSearchExpanded(true);
									setTimeout(() => {
										if (searchInputRef.current) {
											searchInputRef.current.focus();
										}
									}, 100);
								}
							}
						}}
					>
						{searchIconRender}
					</span>
					<input
						ref={searchInputRef}
						type="text"
						className="bpgpb-search-input"
						placeholder={searchPlaceholder || __('Search photos...', 'embed-google-photos')}
						value={searchQuery}
						role="combobox"
						aria-expanded={suggestionsOpen}
						aria-controls={suggestionsId}
						aria-autocomplete="list"
						aria-activedescendant={suggestionsOpen && activeSuggestion >= 0 ? `${suggestionsId}-${activeSuggestion}` : undefined}
						autoComplete="off"
						onChange={(e) => {
							setSearchQuery(e.target.value);
							setShowSuggestions(true);
							setActiveSuggestion(-1);
						}}
						onFocus={() => {
							setShowSuggestions(true);
							// Reached with the Tab key, a closed bar opens.
							if (isExpandable) {
								setIsSearchExpanded(true);
							}
						}}
						onKeyDown={onSearchKeyDown}
						onBlur={() => {
							setShowSuggestions(false);
							setActiveSuggestion(-1);
						}}
					/>
					{searchQuery && (
						<button
							type="button"
							className="bpgpb-search-clear"
							onClick={() => {
								setSearchQuery('');
								if (isExpandable) {
									setIsSearchExpanded(false);
								} else {
									searchInputRef.current?.focus();
								}
							}}
							aria-label={__('Clear search', 'embed-google-photos')}
						>
							&times;
						</button>
					)}
					{voiceEnabled && isExpanded && (
						<button
							type="button"
							className={`bpgpb-search-mic ${isListening ? 'is-listening' : ''}`}
							// Keeps the focus in the search field, so an empty expandable bar does not close before the click.
							onMouseDown={(e) => e.preventDefault()}
							onClick={toggleVoiceSearch}
							aria-label={isListening
								? __('Stop voice search', 'embed-google-photos')
								: __('Search by voice', 'embed-google-photos')}
							aria-pressed={isListening}
							title={__('Search by voice', 'embed-google-photos')}
						>
							{micIcon}
						</button>
					)}
					{suggestionsOpen && (
						<ul className="bpgpb-search-suggestions" role="listbox" id={suggestionsId}>
							{suggestions.map((text, i) => (
								<li
									key={text}
									id={`${suggestionsId}-${i}`}
									role="option"
									aria-selected={i === activeSuggestion}
									className={`bpgpb-search-suggestion ${i === activeSuggestion ? 'is-active' : ''}`}
									// Keep focus on the input so onBlur doesn't close the
									// list before the click lands.
									onMouseDown={(e) => e.preventDefault()}
									onMouseEnter={() => setActiveSuggestion(i)}
									onClick={() => selectSuggestion(text)}
								>
									<span className="bpgpb-search-suggestion-icon" aria-hidden="true">{searchIconRender}</span>
									{highlight(text)}
								</li>
							))}
						</ul>
					)}
				</div>
				{yearChips.length > 1 && isExpanded && (
					<div className="bpgpb-search-chips" role="group" aria-label={__('Filter by year', 'embed-google-photos')}>
						<button
							type="button"
							onMouseDown={(e) => e.preventDefault()}
							className={`bpgpb-search-chip ${!activeYear ? 'is-active' : ''}`}
							aria-pressed={!activeYear}
							onClick={() => setActiveYear(null)}
						>
							{__('All', 'embed-google-photos')}
						</button>
						{yearChips.map((year) => (
							<button
								key={year}
								type="button"
								onMouseDown={(e) => e.preventDefault()}
								className={`bpgpb-search-chip ${activeYear === year ? 'is-active' : ''}`}
								aria-pressed={activeYear === year}
								onClick={() => setActiveYear(activeYear === year ? null : year)}
							>
								{year}
							</button>
						))}
					</div>
				)}
				{searchResultCount && (searchQuery.trim() || activeYear) && isExpanded && searchedPhotos.length > 0 && (
					<div className="bpgpb-search-count" aria-live="polite">
						{sprintf(
							/* translators: 1: number of matches, 2: total number of photos */
							__('%1$d of %2$d photos', 'embed-google-photos'),
							searchedPhotos.length,
							visiblePhotos.length
						)}
					</div>
				)}
			</div>
		);
	};

	// Count badge + sort dropdown shown above the gallery in every layout.
	const renderControls = () => {
		if (!showCountBadge && !showSort) {
			return null;
		}
		return (
			<div className="bpgpb-controls">
				{showCountBadge && (
					<span className="bpgpb-count-badge">
						{sprintf(
							/* translators: %d: number of photos */
							__('%d photos', 'embed-google-photos'),
							visiblePhotos.length
						)}
					</span>
				)}
				{showSort && (
					<select
						className="bpgpb-sort"
						value={sortOrder}
						onChange={(e) => setSortOrder(e.target.value)}
						aria-label={__('Sort photos', 'embed-google-photos')}
					>
						<option value="default">{__('Default order', 'embed-google-photos')}</option>
						<option value="newest">{__('Newest first', 'embed-google-photos')}</option>
						<option value="oldest">{__('Oldest first', 'embed-google-photos')}</option>
						<option value="random">{__('Random', 'embed-google-photos')}</option>
					</select>
				)}
			</div>
		);
	};

	// ---- Carousel (Swiper) — same component in editor + frontend ----
	if (isCarousel) {
		const spaceBetween = swiperGap(columnGap);

		// Re-init cleanly when a structural setting changes.
		const swiperKey = [
			columns.desktop, columns.tablet, columns.mobile,
			carousel.loop, carousel.arrows, carousel.dots,
			carousel.autoplay, carousel.autoplaySpeed, spaceBetween,
			searchedPhotos.length,
		].join('-');

		const swiperSettings = {
			modules: [Navigation, Pagination, Autoplay],
			loop: !!carousel.loop,
			autoplay: carousel.autoplay
				? { delay: carousel.autoplaySpeed || 3000, disableOnInteraction: false }
				: false,
			breakpoints: {
				0: { slidesPerView: columns.mobile ?? 1, spaceBetween },
				577: { slidesPerView: columns.tablet ?? 2, spaceBetween },
				769: { slidesPerView: columns.desktop ?? 3, spaceBetween },
			},
			navigation: carousel.arrows ? { prevEl: prevRef.current, nextEl: nextRef.current } : false,
			// Let Swiper create + manage its own pagination element inside the
			// container (reliable in both the editor iframe and the frontend).
			pagination: carousel.dots ? { clickable: true } : false,
		};

		const hasResults = !showSearch || !searchQuery.trim() || searchedPhotos.length > 0;

		return (
			<div className="bpgpb-gallery-container" id={`bpgpb-${cId}`}>
				{renderSearchBar()}
				{renderControls()}
				{!hasResults ? (
					<div className="bpgpb-search-empty">
						<span className="bpgpb-search-empty-icon">{searchIconRender}</span>
						<p className="bpgpb-search-empty-text">{__('No matching photos found.', 'embed-google-photos')}</p>
					</div>
				) : (
					<div className={`bpgpb-gallery-inner bpgpb-gallery-inner--carousel${kenBurns ? ' bpgpb-kenburns' : ''}`} style={wrapStyle} ref={wrapRef}>
						{carousel.arrows && (
							<>
								<button type="button" ref={prevRef} className="bpgpb-swiper-arrow bpgpb-swiper-arrow--prev" aria-label={__('Previous', 'embed-google-photos')}>‹</button>
								<button type="button" ref={nextRef} className="bpgpb-swiper-arrow bpgpb-swiper-arrow--next" aria-label={__('Next', 'embed-google-photos')}>›</button>
							</>
						)}

						<Swiper
							key={swiperKey}
							{...swiperSettings}
							onBeforeInit={(swiper) => {
								if (carousel.arrows) {
									swiper.params.navigation.prevEl = prevRef.current;
									swiper.params.navigation.nextEl = nextRef.current;
								}
							}}
						>
							{sortedPhotos.map((photo, index) => (
								<SwiperSlide key={photoKey(photo)}>{renderItem(photo, index)}</SwiperSlide>
							))}
						</Swiper>
					</div>
				)}
			</div>
		);
	}

	if (isMemories) {
		const spaceBetween = 15;
		const swiperKey = [
			carousel.loop, carousel.arrows, carousel.dots,
			carousel.autoplay, carousel.autoplaySpeed, spaceBetween,
			searchedPhotos.length,
		].join('-');

		const swiperSettings = {
			modules: [Navigation, Pagination, Autoplay],
			slidesPerView: 'auto',
			spaceBetween,
			// Swiper's loop breaks with auto-width slides when few overflow (it
			// reorders slides without animating); rewind wraps around reliably.
			rewind: !!carousel.loop,
			autoplay: carousel.autoplay
				? { delay: carousel.autoplaySpeed || 3000, disableOnInteraction: false }
				: false,
			navigation: carousel.arrows ? { prevEl: prevRef.current, nextEl: nextRef.current } : false,
			pagination: carousel.dots ? { clickable: true } : false,
			grabCursor: true,
		};

		const hasResults = !showSearch || !searchQuery.trim() || searchedPhotos.length > 0;

		return (
			<div className="bpgpb-gallery-container" id={`bpgpb-${cId}`}>
				{renderSearchBar()}
				{renderControls()}
				{!hasResults ? (
					<div className="bpgpb-search-empty">
						<span className="bpgpb-search-empty-icon">{searchIconRender}</span>
						<p className="bpgpb-search-empty-text">{__('No matching photos found.', 'embed-google-photos')}</p>
					</div>
				) : (
					<div className={`bpgpb-gallery-inner bpgpb-gallery-inner--memories${kenBurns ? ' bpgpb-kenburns' : ''}`} style={wrapStyle} ref={wrapRef}>
						{carousel.arrows && (
							<>
								<button type="button" ref={prevRef} className="bpgpb-swiper-arrow bpgpb-swiper-arrow--prev" aria-label={__('Previous', 'embed-google-photos')}>‹</button>
								<button type="button" ref={nextRef} className="bpgpb-swiper-arrow bpgpb-swiper-arrow--next" aria-label={__('Next', 'embed-google-photos')}>›</button>
							</>
						)}
						<Swiper
							key={swiperKey}
							{...swiperSettings}
							className="bpgpb-memories-swiper"
							onBeforeInit={(swiper) => {
								if (carousel.arrows) {
									swiper.params.navigation.prevEl = prevRef.current;
									swiper.params.navigation.nextEl = nextRef.current;
								}
							}}
						>
							{sortedPhotos.map((photo, index) => (
								<SwiperSlide key={photoKey(photo)} style={{ width: '90px' }}>
									{renderMemoryItem(photo, index)}
								</SwiperSlide>
							))}
						</Swiper>
					</div>
				)}
			</div>
		);
	}

	// ---- Grid / Masonry (with Load More / Pagination) ----
	// A "preview limit" caps the grid to the first N photos with a "View all"
	// button. Load More / Pagination are not used then.
	const limit = Math.max(0, parseInt(previewLimit, 10) || 0);
	const previewActive = limit > 0 && !showAll;

	let pagePhotos = sortedPhotos;
	let showLoadMore = false;
	let totalPages = 1;
	let activePage = 1;
	let showViewAll = false;

	if (previewActive) {
		pagePhotos = sortedPhotos.slice(0, limit);
		showViewAll = sortedPhotos.length > limit;
	} else if (limit > 0) {
		// "View all" shows all photos at once, as the button says.
		pagePhotos = sortedPhotos;
	} else if ('load_more' === paginationType) {
		pagePhotos = sortedPhotos.slice(0, visibleCount);
		showLoadMore = visibleCount < sortedPhotos.length;
	} else if ('pagination' === paginationType) {
		totalPages = Math.ceil(sortedPhotos.length / per);
		activePage = Math.min(page, totalPages);
		const start = (activePage - 1) * per;
		pagePhotos = sortedPhotos.slice(start, start + per);
	}

	const hasResults = !showSearch || !searchQuery.trim() || searchedPhotos.length > 0;

	// A button that goes away after its click hands the keyboard focus to the first photo it added.
	const focusPhoto = (button, index) => {
		const container = button.closest('.bpgpb-gallery-container');
		setTimeout(() => container?.querySelectorAll(triggerSelector)[index]?.focus({ preventScroll: true }), 0);
	};

	// Numbered pagination: change the page
	const goToPage = (nextPage) => {
		if (nextPage === activePage) {
			return;
		}
		setPage(nextPage);
	};

	return (
		<div className="bpgpb-gallery-container" id={`bpgpb-${cId}`}>
			{renderSearchBar()}
			{renderControls()}
			{!hasResults ? (
				<div className="bpgpb-search-empty">
					<span className="bpgpb-search-empty-icon">{searchIconRender}</span>
					<p className="bpgpb-search-empty-text">{__('No matching photos found.', 'embed-google-photos')}</p>
				</div>
			) : (
				<div className={`bpgpb-gallery-inner${kenBurns ? ' bpgpb-kenburns' : ''}`} style={wrapStyle} ref={wrapRef}>
					<div className={`bpgpb-grid bpgpb-grid--${layout}`}>
						{pagePhotos.map(renderItem)}
					</div>

					{showViewAll && (
						<div className="bpgpb-load-more-wrap">
							<button
								type="button"
								className="bpgpb-load-more"
								onClick={(e) => {
									setShowAll(true);
									focusPhoto(e.currentTarget, limit);
								}}
							>
								{sprintf(
									/* translators: %d: total number of photos */
									__('View all %d photos', 'embed-google-photos'),
									sortedPhotos.length
								)}
							</button>
						</div>
					)}

					{!previewActive && 'load_more' === paginationType && showLoadMore && (
						<div className="bpgpb-load-more-wrap">
							<button
								type="button"
								className="bpgpb-load-more"
								onClick={(e) => {
									setVisibleCount((count) => count + per);
									if (visibleCount + per >= sortedPhotos.length) {
										focusPhoto(e.currentTarget, visibleCount);
									}
								}}
							>
								{/* The default of block.json is English: only a text of the author's own is shown as it is. */}
								{!loadMoreText || 'Load More' === loadMoreText ? __('Load More', 'embed-google-photos') : loadMoreText}
							</button>
						</div>
					)}

					{!previewActive && 'pagination' === paginationType && totalPages > 1 && (
						<div className="bpgpb-pagination">
							{Array.from({ length: totalPages }, (unused, i) => (
								<button
									type="button"
									key={i}
									className={`bpgpb-page${activePage === i + 1 ? ' is-active' : ''}`}
									aria-current={activePage === i + 1 ? 'page' : undefined}
									onClick={() => goToPage(i + 1)}
								>
									{i + 1}
								</button>
							))}
						</div>
					)}
				</div>
			)}
		</div>
	);
};

export default Gallery;
