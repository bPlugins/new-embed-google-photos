/**
 * Sync one shared album, calling the server again while it reports "more".
 *
 * The server may answer "more" to split a big album over several requests.
 * onBatch gets every photo added so far, so callers can save progress as it comes.
 * Rejects only if nothing was added; a later failure returns what arrived.
 *
 * @param {Object}   data     bpgpb_sync_album fields (url).
 * @param {string[]} existing syncKeys already in the gallery.
 * @param {Function} onBatch  Called with all photos added so far.
 * @param {Function} stopped  Returns true to stop after the current request.
 * @return {Promise<Array>} New photos. The list has `isPartial` set when Google sent only a part of the album.
 */
export const syncAlbum = async (data, existing = [], onBatch = () => {}, stopped = () => false) => {
	const known = [...existing];
	const added = [];
	for (;;) {
		let res;
		try {
			res = await wp.ajax.post('bpgpb_sync_album', {
				nonce: window.wpApiSettings?.nonce,
				...data,
				existing: JSON.stringify(known),
			});
		} catch (err) {
			if (!added.length) {
				throw err;
			}
			added.isPartial = true;
			break;
		}
		const photos = (res && res.photos) || [];
		added.push(...photos);
		known.push(...photos.map((p) => p.syncKey).filter(Boolean));
		if (res && false === res.complete) {
			added.isPartial = true;
		}
		if (photos.length) {
			onBatch(added);
		}
		if (!res || !res.more || !photos.length || stopped()) {
			break;
		}
	}
	return added;
};

/**
 * Photos for a gallery that shows exactly one album. Album photos not in it
 * (an older link, a template's demo) go; ones still in it keep their edits
 * (alt, link, order); new ones are appended. Picked photos (no syncKey) stay.
 *
 * @param {Array} current     selectedPhotos.
 * @param {Array} albumPhotos Every photo of the album (synced with no existing keys).
 * @return {Object} { photos, added, removed }. Nothing is removed when only a part of the album could be read.
 */
export const mirrorAlbum = (current, albumPhotos) => {
	const inAlbum = new Set(albumPhotos.map((p) => p.syncKey));
	const kept = current.filter((p) => p && (albumPhotos.isPartial || !p.syncKey || inAlbum.has(p.syncKey)));
	const have = new Set(kept.map((p) => p.syncKey).filter(Boolean));
	const added = albumPhotos.filter((p) => !have.has(p.syncKey));
	return { photos: [...kept, ...added], added: added.length, removed: current.length - kept.length };
};
