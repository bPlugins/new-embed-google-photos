<?php
/**
 * Frontend markup for the Gallery for Google Photos block.
 *
 * Renders an empty wrapper carrying the block attributes as JSON. The view
 * script (view.js) rehydrates the shared Gallery React component from it, so
 * the frontend and the editor render every setting identically.
 *
 * @var array $attributes Block attributes provided by WordPress.
 */

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

// The ID goes into HTML ids, CSS and JavaScript selectors, so only letters, digits, "_" and "-" stay.
$bpgpb_cid = isset( $attributes['cId'] ) && is_scalar( $attributes['cId'] ) ? preg_replace( '/[^A-Za-z0-9_-]/', '', (string) $attributes['cId'] ) : '';
if ( '' === $bpgpb_cid ) {
	$bpgpb_cid = wp_unique_id();
}
$bpgpb_id  = 'bpgpbGooglePhotos-' . $bpgpb_cid;

// WordPress saves "&" as "&amp;" in block settings when the author has no unfiltered_html right. Decode every text once,
// before the checks below, so "Tom & Jerry" is shown as it was typed. The output is encoded again further down.
array_walk_recursive(
	$attributes,
	static function ( &$bpgpb_value ) {
		if ( is_string( $bpgpb_value ) ) {
			$bpgpb_value = html_entity_decode( $bpgpb_value, ENT_QUOTES | ENT_HTML5, 'UTF-8' );
		}
	}
);

// Escapes "[" and "]" inside the text values of encoded JSON, so WordPress never runs a title such as "[gallery]".
$bpgpb_no_shortcodes = static function ( $bpgpb_encoded ) {
	return (string) preg_replace_callback(
		'/"[^"]*+"/',
		static function ( $bpgpb_match ) {
			return str_replace( array( '[', ']' ), array( '\u005b', '\u005d' ), $bpgpb_match[0] );
		},
		(string) $bpgpb_encoded
	);
};

// Enrich each photo from its Media Library attachment so the gallery can render
// a low-res blur-up placeholder and a responsive srcset. Done here (rather than
// only at import time) so galleries picked before these features existed get
// them too, without re-importing. Attachment lookups are cached by WP.
//
// The same pass collects Schema.org ImageObject entries for JSON-LD, output
// below. Building it server-side (not in the React view) means search engines
// read the image metadata straight from the HTML, without running JavaScript.
$bpgpb_schema_items = array();
// A photo's fields are single values; a list where a value belongs becomes empty.
$bpgpb_scalar = static function ( $bpgpb_value ) {
	return is_scalar( $bpgpb_value ) ? $bpgpb_value : '';
};
if ( ! empty( $attributes['selectedPhotos'] ) && is_array( $attributes['selectedPhotos'] ) ) {
	foreach ( $attributes['selectedPhotos'] as &$bpgpb_photo ) {
		if ( ! is_array( $bpgpb_photo ) ) {
			continue;
		}

		// SECURITY: block attributes are author-controlled and are re-emitted to
		// the frontend (as JSON in data-attributes, then rehydrated by view.js).
		// A crafted title/url would otherwise reach the lightbox caption
		// and video markup — both rendered via innerHTML — as stored XSS. Treat
		// every field as untrusted and normalise it here, before it is output.
		if ( isset( $bpgpb_photo['id'] ) ) {
			$bpgpb_photo['id'] = absint( $bpgpb_scalar( $bpgpb_photo['id'] ) );
		}
		foreach ( array( 'url', 'thumb', 'placeholder' ) as $bpgpb_url_key ) {
			if ( isset( $bpgpb_photo[ $bpgpb_url_key ] ) ) {
				$bpgpb_photo[ $bpgpb_url_key ] = esc_url_raw( (string) $bpgpb_scalar( $bpgpb_photo[ $bpgpb_url_key ] ) );
			}
		}
		foreach ( array( 'title', 'date', 'alt' ) as $bpgpb_text_key ) {
			if ( isset( $bpgpb_photo[ $bpgpb_text_key ] ) ) {
				// sanitize_text_field() turns a lone "<" ("5 < 6") into "&lt;"; the text is encoded for its place on the page later.
				$bpgpb_photo[ $bpgpb_text_key ] = wp_specialchars_decode( sanitize_text_field( (string) $bpgpb_scalar( $bpgpb_photo[ $bpgpb_text_key ] ) ), ENT_QUOTES );
			}
		}
		if ( isset( $bpgpb_photo['type'] ) ) {
			$bpgpb_photo['type'] = in_array( $bpgpb_photo['type'], array( 'image', 'video' ), true ) ? $bpgpb_photo['type'] : 'image';
		}
		foreach ( array( 'width', 'height' ) as $bpgpb_int_key ) {
			if ( isset( $bpgpb_photo[ $bpgpb_int_key ] ) ) {
				$bpgpb_photo[ $bpgpb_int_key ] = (int) $bpgpb_scalar( $bpgpb_photo[ $bpgpb_int_key ] );
			}
		}
		if ( isset( $bpgpb_photo['srcset'] ) ) {
			// srcset is only ever used as a DOM attribute (React srcSet), but strip
			// any angle brackets/quotes as defence in depth.
			$bpgpb_photo['srcset'] = preg_replace( '/[<>"\']/', '', (string) $bpgpb_scalar( $bpgpb_photo['srcset'] ) );
		}

		// Shared-album photos kept on Google carry their own placeholder/srcset and
		// have no attachment to enrich from; they still get their Schema.org entry.
		if ( isset( $bpgpb_photo['remote'] ) ) {
			$bpgpb_photo['remote'] = ! empty( $bpgpb_photo['remote'] );
		}
		$bpgpb_att_id = ( isset( $bpgpb_photo['id'] ) && empty( $bpgpb_photo['remote'] ) ) ? absint( $bpgpb_photo['id'] ) : 0;
		if ( ! $bpgpb_att_id && empty( $bpgpb_photo['remote'] ) ) {
			continue;
		}

		// Blur-up placeholder: the WordPress "thumbnail" size (~150px) loads almost
		// instantly and looks good blurred. Videos aren't image attachments, so
		// fall back to their stored poster.
		if ( $bpgpb_att_id && empty( $bpgpb_photo['placeholder'] ) ) {
			$bpgpb_ph = wp_get_attachment_image_url( $bpgpb_att_id, 'thumbnail' );
			if ( $bpgpb_ph ) {
				$bpgpb_photo['placeholder'] = $bpgpb_ph;
			} elseif ( ! empty( $bpgpb_photo['thumb'] ) ) {
				$bpgpb_photo['placeholder'] = $bpgpb_photo['thumb'];
			}
		}

		// Responsive srcset: all image sizes WordPress generated for this
		// attachment, so the browser downloads the one that fits the display
		// width. Returns false for videos (not image attachments).
		if ( $bpgpb_att_id && empty( $bpgpb_photo['srcset'] ) ) {
			$bpgpb_srcset = wp_get_attachment_image_srcset( $bpgpb_att_id, 'full' );
			if ( $bpgpb_srcset ) {
				$bpgpb_photo['srcset'] = $bpgpb_srcset;
			}
		}

		// Alt text: fall back to the Media Library attachment's alt when the
		// block has no custom alt, so existing galleries still get one.
		if ( $bpgpb_att_id && empty( $bpgpb_photo['alt'] ) ) {
			$bpgpb_alt = get_post_meta( $bpgpb_att_id, '_wp_attachment_image_alt', true );
			if ( $bpgpb_alt ) {
				$bpgpb_photo['alt'] = $bpgpb_alt;
			}
		}

		// Schema.org ImageObject for each photo (skip videos — those would need a
		// VideoObject with different required fields).
		if ( ! empty( $bpgpb_photo['url'] ) && ( ! isset( $bpgpb_photo['type'] ) || 'video' !== $bpgpb_photo['type'] ) ) {
			$bpgpb_image = array(
				'@type'      => 'ImageObject',
				'contentUrl' => $bpgpb_photo['url'],
			);
			if ( ! empty( $bpgpb_photo['thumb'] ) ) {
				$bpgpb_image['thumbnailUrl'] = $bpgpb_photo['thumb'];
			}
			if ( ! empty( $bpgpb_photo['width'] ) ) {
				$bpgpb_image['width'] = (int) $bpgpb_photo['width'];
			}
			if ( ! empty( $bpgpb_photo['height'] ) ) {
				$bpgpb_image['height'] = (int) $bpgpb_photo['height'];
			}
			// Prefer a saved alt text (Feature: per-image alt), fall back to title.
			$bpgpb_name = '';
			if ( ! empty( $bpgpb_photo['alt'] ) ) {
				$bpgpb_name = $bpgpb_photo['alt'];
			} elseif ( ! empty( $bpgpb_photo['title'] ) ) {
				$bpgpb_name = $bpgpb_photo['title'];
			}
			if ( $bpgpb_name ) {
				$bpgpb_image['name']    = $bpgpb_name;
				$bpgpb_image['caption'] = $bpgpb_name;
			}

			$bpgpb_schema_items[] = array(
				'@type'    => 'ListItem',
				'position' => count( $bpgpb_schema_items ) + 1,
				'item'     => $bpgpb_image,
			);
		}
	}
	unset( $bpgpb_photo );
}

// Kept in the saved block (editor state and older versions), but the gallery on the page does not use them.
$bpgpb_view_attributes = array_diff_key( $attributes, array_flip( array( 'syncUrl', 'keepOnGoogle', 'sessionId', 'photosType', 'favorite', 'album', 'layoutShow', 'albumList', 'albumId' ) ) );
$bpgpb_view_attributes['cId'] = $bpgpb_cid;
if ( isset( $bpgpb_view_attributes['selectedPhotos'] ) ) {
	// Only photos: anything else in the list would stop the gallery's script.
	$bpgpb_view_attributes['selectedPhotos'] = array_values( array_filter( (array) $bpgpb_view_attributes['selectedPhotos'], 'is_array' ) );
}

// SECURITY: esc_attr() leaves entities that are already in the text (such as &quot;) as they are, and the browser
// would decode them into the JSON's own quotes. The hex flags keep every quote, tag and "&" out of the text.
$bpgpb_json = $bpgpb_no_shortcodes( wp_json_encode( $bpgpb_view_attributes, JSON_HEX_TAG | JSON_HEX_AMP | JSON_HEX_APOS | JSON_HEX_QUOT ) );

$bpgpb_wrapper = get_block_wrapper_attributes(
	array(
		'id'    => $bpgpb_id,
		'class' => 'bpgpb-gallery',
	)
);
?>
<div
	<?php echo wp_kses_post( $bpgpb_wrapper ); ?>
	data-attributes='<?php echo esc_attr( $bpgpb_json ); ?>'>
	<noscript><?php esc_html_e( 'Please turn on JavaScript to see this photo gallery.', 'embed-google-photos' ); ?></noscript>
</div>
<?php
// Schema.org JSON-LD (an ItemList of ImageObject) so Google can index the
// gallery images for Google Images / rich results. wp_json_encode escapes
// forward slashes by default, which keeps a stray "</script>" from breaking out.
if ( ! empty( $bpgpb_schema_items ) ) {
	$bpgpb_schema = array(
		'@context'        => 'https://schema.org',
		'@type'           => 'ItemList',
		'itemListElement' => $bpgpb_schema_items,
	);
	wp_print_inline_script_tag(
		$bpgpb_no_shortcodes( wp_json_encode( $bpgpb_schema, JSON_HEX_TAG | JSON_HEX_AMP | JSON_HEX_APOS | JSON_HEX_QUOT ) ),
		array( 'type' => 'application/ld+json' )
	);
}
?>
