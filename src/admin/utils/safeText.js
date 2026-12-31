/**
 * A translated text for a place that prints HTML (the shared Getting Started and changelog parts). Translations come
 * from outside the plugin, so only these tags stay tags, without attributes; everything else is shown as text.
 *
 * @param {string} text The text. Entities such as &rsaquo; stay as they are.
 */
export const safeText = (text) => String(text)
	.split(/(<\/?(?:strong|code|em)>)/)
	.map((part, i) => i % 2 ? part : part.replace(/</g, '&lt;').replace(/>/g, '&gt;'))
	.join('');
