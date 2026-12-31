// Drives the Google Photos Picker flow from the editor.
// All Google calls happen server-side (the token stays on the server); this
// only talks to our own admin-ajax handlers.

import { __ } from '@wordpress/i18n';

const ajax = (action, data = {}) =>
	new Promise((resolve, reject) => {
		wp.ajax.post(action, data).done(resolve).fail(reject);
	});

// Resolves after `ms`, or immediately if the abort signal fires — so a Cancel
// click doesn't have to wait out the current poll interval.
const wait = (ms, signal) =>
	new Promise((resolve) => {
		const timer = setTimeout(resolve, ms);
		if (signal) {
			signal.addEventListener(
				'abort',
				() => {
					clearTimeout(timer);
					resolve();
				},
				{ once: true }
			);
		}
	});

const isPickerUri = (uri) => {
	try {
		return 'https://photos.google.com' === new URL(uri).origin;
	} catch (e) {
		return false;
	}
};

/**
 * Run the full pick -> poll -> import cycle.
 *
 * @param {string}   nonce           wp_rest nonce.
 * @param {Function} onStatus        Optional progress callback (receives a string).
 * @param {Object}   [options]       Extra options.
 * @param {AbortSignal} [options.signal] Abort the wait/poll loop (Cancel button).
 * @return {Promise<Array>} Imported photos: [{ id, url, thumb, width, height }], with `failed` (a number) and `isPartial`.
 */
export async function runPicker(nonce, onStatus = () => {}, { signal } = {}) {
	onStatus(__('Creating a Google Photos session…', 'embed-google-photos'));
	const session = await ajax('bpgpb_create_picker_session', { nonce });

	const {
		sessionId,
		pickerUri,
		pollIntervalMs = 3000,
		timeoutMs = 300000,
	} = session || {};

	// Google's own picker page only; the server checks it too (clean_picker_uri in includes/google-api.php).
	if (!sessionId || !isPickerUri(pickerUri)) {
		throw new Error(__('Could not start a Google Photos session.', 'embed-google-photos'));
	}

	const popup = window.open(pickerUri, 'bpgpbPicker', 'width=1024,height=768');
	if (!popup) {
		throw new Error(__('Your browser blocked the Google Photos window. Allow pop-ups for this site and try again.', 'embed-google-photos'));
	}

	onStatus(__('Waiting for you to pick photos in Google Photos…', 'embed-google-photos'));
	const startedAt = Date.now();
	// Every one or two seconds while most people pick, then as often as Google suggests.
	const interval = Math.max(1000, Math.min(pollIntervalMs, 2000));
	let picked = false;
	let misses = 0;

	// The only reliable signal that the user finished picking is the server-side
	// `mediaItemsSet` flag. We deliberately do NOT treat `popup.closed` as a
	// "cancelled" signal: on live HTTPS sites Google routes the picker through
	// its login/consent screen, whose COOP policy severs our reference to the
	// popup so `popup.closed` reads true even while the window is still open.
	// Relying on it made the flow give up after a few seconds and import nothing.
	// So we simply poll until the selection registers or the timeout elapses.
	while (Date.now() - startedAt < timeoutMs) {
		if (signal?.aborted) {
			break;
		}

		await wait(Date.now() - startedAt < 300000 ? interval : Math.max(interval, pollIntervalMs), signal);

		if (signal?.aborted) {
			break;
		}

		let status;
		try {
			status = await ajax('bpgpb_poll_picker_session', { nonce, sessionId });
			misses = 0;
		} catch (error) {
			// One lost answer does not end the picking; several in a row do.
			if (++misses >= 4) {
				throw error;
			}
		}
		if (status && status.mediaItemsSet) {
			picked = true;
			break;
		}
	}

	// Best-effort: auto-close the picker window ~2.5s after "Done" (retrying a
	// few times). Call close() unconditionally — when Google routed the picker
	// through its login/consent screen its COOP policy severs our window
	// reference, which makes popup.closed report true even while the window is
	// open; in that severed case the browser blocks close() and the user has to
	// close the window manually. This is a Google-side limitation.
	setTimeout(function closePicker(attempt = 0) {
		try {
			if (popup) {
				popup.close();
			}
		} catch (e) {
			// ignore cross-origin / severed-reference errors
		}
		if (popup && !popup.closed && attempt < 4) {
			setTimeout(() => closePicker(attempt + 1), 500);
		}
	}, 2500);

	// Cancelled: return empty, so the caller keeps the current gallery without an error.
	if (signal?.aborted) {
		return [];
	}
	if (!picked) {
		throw new Error(__('No photos were chosen in time. Please try again.', 'embed-google-photos'));
	}

	onStatus(__('Importing photos into your Media Library…', 'embed-google-photos'));
	const result = await ajax('bpgpb_import_picked_photos', { nonce, sessionId });

	const photos = result && Array.isArray(result.photos) ? [...result.photos] : [];
	if (!photos.length) {
		throw new Error(__('No photos came back from Google. Please try again.', 'embed-google-photos'));
	}
	photos.failed = Number(result.failed) || 0;
	photos.isPartial = false === result.complete;
	return photos;
}
