// The fields of a photo that are text. Hand-written markup may hold a number or an object there, which would stop the
// search, the captions and the panels of the editor.
const PHOTO_TEXTS = ['title', 'alt', 'date', 'type', 'url', 'thumb', 'placeholder', 'srcset'];

/**
 * A saved value as text; one that cannot be text is empty, as on the public page (render.php).
 *
 * @param {*} value The saved value.
 */
export const toText = (value) => (['string', 'number'].includes(typeof value) ? String(value) : '');

/**
 * The photos with these fields as text. A photo without a wrong value stays the same object, and every entry keeps its
 * place in the list.
 *
 * @param {Array} photos selectedPhotos.
 */
export const withPhotoTexts = (photos) => (Array.isArray(photos) ? photos : []).map((photo) => {
	if (!photo || 'object' !== typeof photo) {
		return photo;
	}
	const wrong = PHOTO_TEXTS.filter((key) => undefined !== photo[key] && 'string' !== typeof photo[key]);
	return wrong.length ? { ...photo, ...Object.fromEntries(wrong.map((key) => [key, toText(photo[key])])) } : photo;
});
