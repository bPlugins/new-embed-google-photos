import { __ } from '@wordpress/i18n';

import { elementorTabIcon, gutenbergTabIcon, phpTabIcon, shortcodeTabIcon } from './icons';
import { safeText } from './safeText';

const slug = 'embed-google-photos';

// Single source of truth for the documentation links used across the dashboard,
// the block sidebar and the gallery screens.
export const docsUrl = 'https://bplugins.com/docs/embed-google-photos/getting-started/';
export const authDocsUrl = `${docsUrl}#google-authorization`;

// YouTube videos linked from the block settings (opened in a new tab).
const yt = (id) => `https://www.youtube.com/watch?v=${id}`;
export const videos = {
    keepOnGoogle: yt('bCVATx0aCN4'),
    layouts: yt('7HSCQyEcj4Q'),
    lightbox: yt('iqEEWkPLGhg'),
    search: yt('Xhtj8BHlCis'),
    photosVideos: yt('66xcoyUd0-4'),
    hover: yt('PdxgwOOt8jM'),
    pagination: yt('j3qaTZW8BRo'),
    carousel: yt('7g4miYg2Ah8'),
    responsiveSeo: yt('hiF4acT4JnQ'),
};


export const dashboardInfo = (info) => {
    const { version, adminUrl, imagesUrl = '' } = info;

    return {
        name: 'Gallery for Google Photos',
        displayName: 'Gallery for Google Photos',
        description: __('Embed stunning Google Photos galleries directly into your WordPress site — grid, masonry and carousel layouts, captions, hover effects and a built-in lightbox.', 'embed-google-photos'),
        slug,
        version,
        displayOurPlugins: false,
        media: {
            logo: `${imagesUrl}icon-128x128.png`,
            thumbnail: `${imagesUrl}thumbnail.svg`,
            video: 'https://www.youtube.com/watch?v=ufKMktJm1ho'
        },
        pages: {
            org: `https://wordpress.org/plugins/${slug}/`,
            docs: docsUrl,
            pricing: `https://bplugins.com/products/${slug}/pricing`,
        },
        freemius: {
            product_id: 34444,
            plan_id: 56638
        },
        adminUrl,
        startButton: {
            label: __('Create a Gallery', 'embed-google-photos'),
            url: `${adminUrl}post-new.php?post_type=bpgpb_gallery`,
        },
    };
};

// Each demo opens on the demo site in a new tab.
const demosUrl = `https://bplugins.com/products/${slug}/#demos`;
export const demoInfo = {
    allInOneLabel: __('See All Demos', 'embed-google-photos'),
    allInOneLink: demosUrl,
    demos: [
        {
            title: __('Layouts', 'embed-google-photos'),
            children: [
                { title: __('Grid', 'embed-google-photos'), url: demosUrl },
                { title: __('Masonry', 'embed-google-photos'), url: demosUrl },
                { title: __('Carousel', 'embed-google-photos'), url: demosUrl },
            ],
        },
    ],
};

export const welcomeInfo = (adminUrl) => ({
    keywords: [__('Grid', 'embed-google-photos'), __('Masonry', 'embed-google-photos'), __('Carousel', 'embed-google-photos'), __('Lightbox', 'embed-google-photos')],
    keywordsLabel: __('Layouts', 'embed-google-photos'),
    // Renders the "Open Documentation →" button under the Getting Started tabs.
    pages: { docs: docsUrl },
    gettingStarted: {
        tabs: [
            {
                key: 'gutenberg',
                label: __('Gutenberg', 'embed-google-photos'),
                icon: gutenbergTabIcon,
                steps: [
                    {
                        num: 1,
                        title: __('Add the Gallery for Google Photos block', 'embed-google-photos'),
                        body: safeText(__('Open the block editor on any post or page. Click the <strong>+</strong> icon or type <strong>/google-photos</strong> to insert the Gallery for Google Photos block.', 'embed-google-photos')),
                        link: { url: `${adminUrl}post-new.php`, label: __('Open Editor', 'embed-google-photos') },
                    },
                    {
                        num: 2,
                        title: __('Connect & pick photos', 'embed-google-photos'),
                        body: safeText(__('Authorize your Google account in the block sidebar, then click <strong>Select from Google Photos</strong> to import images and videos. First time here? Follow the step-by-step guide to get your Client ID, Client Secret and Refresh Token.', 'embed-google-photos')),
                        link: { url: authDocsUrl, label: __('Google Authorization Guide', 'embed-google-photos'), external: true },
                    },
                    {
                        num: 3,
                        title: __('Style & publish', 'embed-google-photos'),
                        body: safeText(__('Choose a layout, captions and hover effects from the settings, then click <strong>Publish</strong>.', 'embed-google-photos')),
                    },
                ],
            },
            {
                key: 'shortcode',
                label: __('ShortCode', 'embed-google-photos'),
                icon: shortcodeTabIcon,
                steps: [
                    {
                        num: 1,
                        title: __('Create a Gallery', 'embed-google-photos'),
                        body: safeText(__('Go to <strong>Gallery for Google Photos &rsaquo; Add New Gallery</strong>, pick your photos and configure the layout, then publish.', 'embed-google-photos')),
                        link: { url: `${adminUrl}post-new.php?post_type=bpgpb_gallery`, label: __('Add New Gallery', 'embed-google-photos') },
                    },
                    {
                        num: 2,
                        title: __('Copy the shortcode', 'embed-google-photos'),
                        body: safeText(__('In <strong>Gallery for Google Photos &rsaquo; All Galleries</strong>, copy the shortcode from the <strong>ShortCode</strong> column.', 'embed-google-photos')),
                        link: { url: `${adminUrl}edit.php?post_type=bpgpb_gallery`, label: __('All Galleries', 'embed-google-photos') },
                    },
                    {
                        num: 3,
                        title: __('Paste anywhere', 'embed-google-photos'),
                        body: safeText(__('Paste the shortcode (e.g. <code>[google_photos id=123]</code>) into any post, page, widget or Shortcode block.', 'embed-google-photos')),
                    },
                ],
            },
            {
                key: 'elementor',
                label: __('Elementor', 'embed-google-photos'),
                icon: elementorTabIcon,
                steps: [
                    {
                        num: 1,
                        title: __('Create a Gallery', 'embed-google-photos'),
                        body: safeText(__('Go to <strong>Gallery for Google Photos &rsaquo; Add New Gallery</strong>, pick your photos, style the gallery and publish it.', 'embed-google-photos')),
                        link: { url: `${adminUrl}post-new.php?post_type=bpgpb_gallery`, label: __('Add New Gallery', 'embed-google-photos') },
                    },
                    {
                        num: 2,
                        title: __('Copy the shortcode', 'embed-google-photos'),
                        body: safeText(__('In <strong>Gallery for Google Photos &rsaquo; All Galleries</strong>, copy the shortcode (e.g. <code>[google_photos id=123]</code>) from the <strong>ShortCode</strong> column.', 'embed-google-photos')),
                        link: { url: `${adminUrl}edit.php?post_type=bpgpb_gallery`, label: __('All Galleries', 'embed-google-photos') },
                    },
                    {
                        num: 3,
                        title: __('Paste into a Shortcode widget', 'embed-google-photos'),
                        body: safeText(__('Edit your page with Elementor, search for the <strong>Shortcode</strong> widget, drag it in and paste the shortcode. The full gallery renders with all your settings — edit the gallery any time and every page updates automatically.', 'embed-google-photos')),
                    },
                ],
            },
            {
                key: 'php',
                label: __('Theme / PHP', 'embed-google-photos'),
                icon: phpTabIcon,
                steps: [
                    {
                        num: 1,
                        title: __('Create a Gallery', 'embed-google-photos'),
                        body: safeText(__('Go to <strong>Gallery for Google Photos &rsaquo; Add New Gallery</strong>, configure it and publish. Note the gallery ID shown in the list table.', 'embed-google-photos')),
                        link: { url: `${adminUrl}edit.php?post_type=bpgpb_gallery`, label: __('All Galleries', 'embed-google-photos') },
                    },
                    {
                        num: 2,
                        title: __('Open your template', 'embed-google-photos'),
                        body: safeText(__('Open the theme template file where you want the gallery — for example <code>single.php</code>, <code>page.php</code> or a template part.', 'embed-google-photos')),
                    },
                    {
                        num: 3,
                        title: __('Render via do_shortcode', 'embed-google-photos'),
                        body: safeText(__('Add <code>&lt;?php echo do_shortcode(\'[google_photos id=123]\'); ?&gt;</code> (replace <em>123</em> with your gallery ID) to render it on the front end.', 'embed-google-photos')),
                    },
                ],
            },
        ],
    },
    changelogsLimit: 6,
    changelogsReadMoreLabel: __('View More Changelogs', 'embed-google-photos'),
    changelogs: [
        {
            version: '1.6.0',
            type: 'new',
            list: [
                safeText(__('Security: Answers from Google and the template server are checked and cleaned.', 'embed-google-photos')),
                safeText(__('Security: Saved gallery text, IDs and colors can no longer add a script or load a file from another site.', 'embed-google-photos')),
                safeText(__('Fixed: Photo titles with quotes or square brackets no longer leave a gallery blank.', 'embed-google-photos')),
                safeText(__('Fixed: Numbered page buttons follow the button styles.', 'embed-google-photos')),
                safeText(__('New: The shortcode also works as [bpgpb_google_photos].', 'embed-google-photos')),
                safeText(__('Improved: The Template Library shows errors with a "Try again" button.', 'embed-google-photos')),
            ],
        },
    ],
});
