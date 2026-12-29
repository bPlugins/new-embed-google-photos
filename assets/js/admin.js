/**
 * Gallery list: click a shortcode box to copy it.
 * One delegated listener, no global functions or inline handlers.
 */
(function () {
	var __ = window.wp && wp.i18n ? wp.i18n.__ : function (text) { return text; };

	function copy(input) {
		var box = input.closest('.bpgpbFrontShortcode');
		var tooltip = box ? box.querySelector('.bpgpb-tooltip') : null;

		function showCopied() {
			if (!tooltip) {
				return;
			}
			tooltip.textContent = __('Copied Successfully!', 'embed-google-photos');
			setTimeout(function () {
				tooltip.textContent = __('Copy To Clipboard', 'embed-google-photos');
			}, 1500);
		}

		function fallbackCopy() {
			input.select();
			input.setSelectionRange(0, 99999);
			try {
				if (document.execCommand('copy')) {
					showCopied();
				}
			} catch (err) {
				// The browser refused; the text stays selected for a manual copy.
			}
		}

		if (navigator.clipboard) {
			navigator.clipboard.writeText(input.value).then(showCopied).catch(fallbackCopy);
		} else {
			fallbackCopy();
		}
	}

	document.addEventListener('click', function (event) {
		var input = event.target.closest ? event.target.closest('input[data-bpgpb-copy]') : null;
		if (input) {
			copy(input);
		}
	});
})();
