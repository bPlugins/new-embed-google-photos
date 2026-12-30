import { elementorTabIcon, gutenbergTabIcon, phpTabIcon, shortcodeTabIcon } from './icons';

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
    delivery: yt('i4cJV2gwrRs'),
};


export const dashboardInfo = (info) => {
    const { version, adminUrl, imagesUrl = '' } = info;

    return {
        name: 'Gallery for Google Photos',
        displayName: 'Gallery for Google Photos',
        description: 'Embed stunning Google Photos galleries directly into your WordPress site — grid, masonry and carousel layouts, captions, hover effects and a built-in lightbox.',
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
            label: 'Create a Gallery',
            url: `${adminUrl}post-new.php?post_type=bpgpb_gallery`,
        },
    };
};

// Each demo opens on the demo site in a new tab.
const demosUrl = `https://bplugins.com/products/${slug}/#demos`;
export const demoInfo = {
    allInOneLabel: 'See All Demos',
    allInOneLink: demosUrl,
    demos: [
        {
            title: 'Layouts',
            children: [
                { title: 'Grid', url: demosUrl },
                { title: 'Masonry', url: demosUrl },
                { title: 'Carousel', url: demosUrl },
            ],
        },
    ],
};

export const welcomeInfo = (adminUrl) => ({
    keywords: ['Grid', 'Masonry', 'Carousel', 'Lightbox'],
    keywordsLabel: 'Layouts',
    // Renders the "Open Documentation →" button under the Getting Started tabs.
    pages: { docs: docsUrl },
    gettingStarted: {
        tabs: [
            {
                key: 'gutenberg',
                label: 'Gutenberg',
                icon: gutenbergTabIcon,
                steps: [
                    {
                        num: 1,
                        title: 'Add the Gallery for Google Photos block',
                        body: 'Open the block editor on any post or page. Click the <strong>+</strong> icon or type <strong>/google-photos</strong> to insert the Gallery for Google Photos block.',
                        link: { url: `${adminUrl}post-new.php`, label: 'Open Editor' },
                    },
                    {
                        num: 2,
                        title: 'Connect & pick photos',
                        body: 'Authorize your Google account in the block sidebar, then click <strong>Select from Google Photos</strong> to import images and videos. First time here? Follow the step-by-step guide to get your Client ID, Client Secret and Refresh Token.',
                        link: { url: authDocsUrl, label: 'Google Authorization Guide', external: true },
                    },
                    {
                        num: 3,
                        title: 'Style & publish',
                        body: 'Choose a layout, captions and hover effects from the settings, then click <strong>Publish</strong>.',
                    },
                ],
            },
            {
                key: 'shortcode',
                label: 'ShortCode',
                icon: shortcodeTabIcon,
                steps: [
                    {
                        num: 1,
                        title: 'Create a Gallery',
                        body: 'Go to <strong>Gallery for Google Photos &rsaquo; Add New Gallery</strong>, pick your photos and configure the layout, then publish.',
                        link: { url: `${adminUrl}post-new.php?post_type=bpgpb_gallery`, label: 'Add New Gallery' },
                    },
                    {
                        num: 2,
                        title: 'Copy the shortcode',
                        body: 'In <strong>Gallery for Google Photos &rsaquo; All Galleries</strong>, copy the shortcode from the <strong>ShortCode</strong> column.',
                        link: { url: `${adminUrl}edit.php?post_type=bpgpb_gallery`, label: 'All Galleries' },
                    },
                    {
                        num: 3,
                        title: 'Paste anywhere',
                        body: 'Paste the shortcode (e.g. <code>[google_photos id=123]</code>) into any post, page, widget or Shortcode block.',
                    },
                ],
            },
            {
                key: 'elementor',
                label: 'Elementor',
                icon: elementorTabIcon,
                steps: [
                    {
                        num: 1,
                        title: 'Create a Gallery',
                        body: 'Go to <strong>Gallery for Google Photos &rsaquo; Add New Gallery</strong>, pick your photos, style the gallery and publish it.',
                        link: { url: `${adminUrl}post-new.php?post_type=bpgpb_gallery`, label: 'Add New Gallery' },
                    },
                    {
                        num: 2,
                        title: 'Copy the shortcode',
                        body: 'In <strong>Gallery for Google Photos &rsaquo; All Galleries</strong>, copy the shortcode (e.g. <code>[google_photos id=123]</code>) from the <strong>ShortCode</strong> column.',
                        link: { url: `${adminUrl}edit.php?post_type=bpgpb_gallery`, label: 'All Galleries' },
                    },
                    {
                        num: 3,
                        title: 'Paste into a Shortcode widget',
                        body: 'Edit your page with Elementor, search for the <strong>Shortcode</strong> widget, drag it in and paste the shortcode. The full gallery renders with all your settings — edit the gallery any time and every page updates automatically.',
                    },
                ],
            },
            {
                key: 'php',
                label: 'Theme / PHP',
                icon: phpTabIcon,
                steps: [
                    {
                        num: 1,
                        title: 'Create a Gallery',
                        body: 'Go to <strong>Gallery for Google Photos &rsaquo; Add New Gallery</strong>, configure it and publish. Note the gallery ID shown in the list table.',
                        link: { url: `${adminUrl}edit.php?post_type=bpgpb_gallery`, label: 'All Galleries' },
                    },
                    {
                        num: 2,
                        title: 'Open your template',
                        body: 'Open the theme template file where you want the gallery — for example <code>single.php</code>, <code>page.php</code> or a template part.',
                    },
                    {
                        num: 3,
                        title: 'Render via do_shortcode',
                        body: 'Add <code>&lt;?php echo do_shortcode(\'[google_photos id=123]\'); ?&gt;</code> (replace <em>123</em> with your gallery ID) to render it on the front end.',
                    },
                ],
            },
        ],
    },
    changelogsLimit: 6,
    changelogsReadMoreLabel: 'View More Changelogs',
    changelogs: [
        {
            version: '1.6.0',
            type: 'new',
            list: [
                'Security: Answers from Google and the template server are checked and cleaned.',
                'Security: Saved gallery text, IDs and colors can no longer add a script or load a file from another site.',
                'Fixed: Photo titles with quotes or square brackets no longer leave a gallery blank.',
                'Fixed: Numbered page buttons follow the button styles.',
                'New: The shortcode also works as [bpgpb_google_photos].',
                'Improved: The Template Library shows errors with a "Try again" button.',
            ],
        },
    ],
});
