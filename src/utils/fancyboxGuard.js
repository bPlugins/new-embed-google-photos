/**
 * Other plugins may load their own Fancybox CSS on every page, often another
 * version (v6 vs our v5): same class names, different rules, which hides or
 * breaks our lightbox. While ours is open their Fancybox rules are taken out
 * of the page, and put back when it closes; the rest of their CSS is untouched.
 */

// Fancybox / its Carousel, Thumbs, Panzoom and Toolbar classes, plus the page-lock classes.
const FANCY_SELECTOR = /fancybox|(^|[\s,>+~(])\.f-[a-z]|with-fancybox|hide-scrollbar/i;
// Fancybox keyframes (f-fadeIn, f-spin …); a later copy with the same name would replace ours.
const FANCY_KEYFRAMES = /^f-/;

const isFancyRule = (rule) =>
	(rule.selectorText && FANCY_SELECTOR.test(rule.selectorText)) ||
	(rule.type === CSSRule.KEYFRAMES_RULE && FANCY_KEYFRAMES.test(rule.name));

// Our own stylesheets carry the bpgpb lightbox skins; those stay.
const isOwnSheet = (sheet) => {
	const id = sheet.ownerNode?.id || '';
	if (0 === id.indexOf('bpgpb-')) {
		return true;
	}
	try {
		return Array.from(sheet.cssRules).some((r) => (r.selectorText || '').includes('bpgpb'));
	} catch (e) {
		return false;
	}
};

let removed = null;

// Delete the matching rules of one sheet / @media / @supports / @layer block, last first so indexes hold.
const strip = (parent) => {
	let rules;
	try {
		rules = parent.cssRules;
	} catch (e) {
		return; // cross-origin sheet: unreadable, so it can't be changed either
	}
	for (let i = rules.length - 1; 0 <= i; i--) {
		const rule = rules[i];
		if (isFancyRule(rule)) {
			removed.push({ parent, index: i, css: rule.cssText });
			parent.deleteRule(i);
		} else if (rule.cssRules && 'function' === typeof rule.deleteRule) {
			strip(rule);
		}
	}
};

/** Take other plugins' Fancybox rules out of the page while our lightbox is open. */
export const guardFancybox = (doc = document) => {
	if (removed) {
		return;
	}
	removed = [];
	Array.from(doc.styleSheets).forEach((sheet) => {
		if (!sheet.disabled && !isOwnSheet(sheet)) {
			strip(sheet);
		}
	});
};

/** Put the rules back once our lightbox has closed. */
export const releaseFancybox = () => {
	if (!removed) {
		return;
	}
	// Reverse of removal order: each block gets its rules back lowest index first.
	for (let i = removed.length - 1; 0 <= i; i--) {
		const { parent, index, css } = removed[i];
		try {
			parent.insertRule(css, Math.min(index, parent.cssRules.length));
		} catch (e) {
			/* sheet gone or rule no longer valid */
		}
	}
	removed = null;
};
