/**
 * A saved address, if it opens over http(s); otherwise undefined, so a link gets no `href`. Block attributes are
 * untrusted, and a `javascript:` address in a link would run when a visitor clicks it.
 *
 * @param {*} value The saved address.
 */
export const httpUrl = (value) => {
	try {
		return ['http:', 'https:'].includes(new URL(value, document.baseURI).protocol) ? value : undefined;
	} catch (e) {
		return undefined;
	}
};
