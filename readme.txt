=== Gallery for Google Photos – share your albums right on your site ===
Contributors: bplugins, abuhayat, btechnologies
Donate link: https://www.buymeacoffee.com/abuhayat
Tags: block, photos, google photos, gallery, album
Requires at least: 6.6
Tested up to: 7.2
Stable tag: 1.6.0
Requires PHP: 7.4
License: GPLv3 or later
License URI: https://www.gnu.org/licenses/gpl-3.0.html

Import Google Photos or paste a shared album link, and show them as responsive grid, masonry, carousel, or story galleries.

== Description ==

Show photos and videos from Google Photos as responsive grid, masonry, carousel and story galleries. Pick your media with Google's official Photos Picker (it is saved to your own Media Library), or paste the link of a shared album (no Google keys needed; its photos load from Google). Design the gallery in the block editor and use it as a block or a shortcode.

[Documentation](https://bplugins.com/docs/embed-google-photos/getting-started/) | [Support](https://wordpress.org/support/plugin/embed-google-photos/) | [Demo](https://bplugins.com/products/embed-google-photos/#demos)

https://www.youtube.com/watch?v=3-hGZiDSo1g

Use it for photography portfolios, travel blogs, event recaps, real-estate listings or client galleries. It works with any WordPress theme.

= Features =

**Import**

- **Photos Picker**: Import photos and videos from your Google Photos account. They are saved to your Media Library, so galleries keep working after your Google session ends.
- **Shared album link**: Paste a shared album link and click Save & Sync. No Client ID or Client Secret needed; the photos load straight from Google and use no space on your server.
- **Your own Google credentials**: They are stored only on your server.
- **Media type**: Show all media, photos only or videos only.

**Layouts and style**

- Grid, Masonry, Carousel (autoplay, loop, arrows, dots) and Memories (story bubbles).
- Responsive columns, column and row gap, aspect ratio, image border.
- Captions from the title or date, below the image or over it on hover, with typography and colors.
- Hover effects (zoom, overlay, caption slide-in) and a date/size overlay.
- Filter presets (Grayscale, Sepia, Vintage, Warm, Cool) with optional reveal on hover.
- Focal-point cropping for all images or per photo, and Ken Burns motion.

**Search and navigation**

- Live search by title or date (imported photos), always visible or expandable, with voice search, suggestions, highlighted matches, a result count and year chips.
- Sort dropdown (random; newest or oldest for imported photos), photo count badge, preview limit with a "View all" button.
- Show all, Load More or numbered pagination, with button styling.

**Lightbox**

- Full-screen PeekBox lightbox for photos and videos: captions, keyboard navigation, slideshow, thumbnails, zoom and full screen.
- Optional download button, share buttons (Facebook, X, Pinterest, copy link) and a link to the open photo.
- Video controls, autoplay, muted, loop and fit to window.

**Performance and SEO**

- Blur-up lazy loading, responsive srcset images, Schema.org ImageObject markup and per-image alt text.

**Editor**

- Gallery templates in the editor toolbar (the library connects to the bPlugins template server only after an administrator clicks Connect; see External Services).
- Drag to reorder photos, JSON import/export of a gallery's settings, a shortcode ([google_photos id=..]) and a help dashboard.

= Gallery for Google Photos Pro =

Gallery for Google Photos Pro is a separate plugin, sold on [bplugins.com](https://bplugins.com/products/embed-google-photos/). It adds Justified, Mosaic and Timeline layouts, design presets, more carousel effects, lightbox EXIF display, per-image links, extra image styling, album auto-sync with WP-Cron, live event mode, several albums per gallery, client picks (proofing), download as ZIP, gallery expiry, analytics, media cleanup, right-click protection, watermarks and WebP conversion. Everything described above under Features works in this plugin without Pro.

= Quick start =

https://www.youtube.com/watch?v=ufKMktJm1ho

1. Install and activate the plugin.
2. Add the **Gallery for Google Photos** block to a post or page.
3. Paste a shared album link and click **Save & Sync**, or add your Google Client ID and Client Secret in the block's Authorization sidebar and click **Select from Google Photos**. The [Google Authorization guide](https://bplugins.com/docs/embed-google-photos/getting-started/#google-authorization) explains the one-time Google Cloud setup.
4. Choose a layout and settings, then publish. To use the gallery elsewhere, create it under **Gallery for Google Photos > Add New Gallery** and copy its shortcode.

Feedback and feature requests: [support@bplugins.com](mailto:support@bplugins.com).

== Installation ==

### From Gutenberg Editor:
1. Go to the WordPress Block/Gutenberg Editor
2. Search For **Gallery for Google Photos**
3. Click on the **Gallery for Google Photos** block to add the block

### Download & Upload:
1. Download the **Gallery for Google Photos** plugin (*.zip file*)
2. In your admin area, go to the Plugins menu and click on **Add New**
3. Click on **Upload Plugin** and choose the **`embed-google-photos.zip`** file and click on **Install Now**
4. Activate the plugin and Enjoy!

### Manually:
1. Download and upload the **Gallery for Google Photos** plugin to the **`/wp-content/plugins/`** directory
2. Activate the plugin through the Plugins menu in WordPress


== Frequently Asked Questions ==

= How do I get my Google Client ID, Client Secret and Refresh Token? =

It is a one-time setup in the Google Cloud Console: create a project, enable the Photos Picker API, create an OAuth client, then generate a refresh token. The [Google Authorization guide](https://bplugins.com/docs/embed-google-photos/getting-started/#google-authorization) walks through every step with screenshots. You can also open it any time from the block's Authorization sidebar or the **Help** tab on the Gallery for Google Photos screens.

= Is Gallery for Google Photos free? =

Yes, Gallery for Google Photos is a free Gutenberg block plugin. The free version includes Grid, Masonry, Carousel, and Memories layouts, the PeekBox lightbox, pagination, captions, hover effects, live search, visual filters, focal-point cropping, lazy loading, and more.

= What does the Pro version add? =

Gallery for Google Photos Pro is a separate plugin. It adds Justified, Mosaic and Timeline layouts, design presets, more carousel effects, lightbox EXIF display, album auto-sync, live event mode, several albums per gallery, client picks, download as ZIP, gallery expiry, analytics, media cleanup, right-click protection, watermarks, WebP conversion, per-image links and a frontend filter bar. This plugin works fully without it.

= Is this plugin made by Google? =

No. This plugin is made by bPlugins. It is not affiliated with, endorsed by or sponsored by Google. Google Photos is a trademark of Google LLC.

= Do my Google credentials stay on my server? =

Yes. Your Google Client ID, Client Secret, and Refresh Token are stored only in your WordPress database and sent only to Google's servers. They are never transmitted to bPlugins or any third party.

= How does Album Auto-Sync work? =

Album Auto-Sync is part of the separate Pro plugin. It uses WP-Cron to check a shared album on your chosen interval and adds any new photos to the gallery; the photos load straight from Google. In the free version, click Save & Sync in the block to add new album photos.

= Can I show a shared Google Photos album without OAuth? =

Yes, in the free version. Paste the album's share link into the block and click Save & Sync. No Client ID or Client Secret is needed, and the photos load straight from Google. Pro adds auto-sync, several albums with tabs, and Live Event Mode.

= Can I use it outside the Gutenberg editor? =

Yes. Every gallery generates a shortcode [google_photos id=..] that works in the Classic Editor, page builders, widget areas, and template files.

= Does it work with any WordPress theme? =

Yes, it works with any standard WordPress theme and supports wide and full alignment.

= Can I change block settings? =

Yes, you can change all gallery settings from the Gutenberg block editor's right sidebar.

= How many galleries can I create? =

Unlimited. You can create as many galleries as you need.

= Can I filter images and videos? =

Yes. In the free version you can filter by media type (All, Photos, Videos) in the editor. The Pro version also adds a frontend filter bar so visitors can filter on the live page.

= Why do my Google Photos credentials/refresh token expire after 7 days? =

If your Google Cloud OAuth app is set to "Testing" mode, Google automatically expires refresh tokens after 7 days, requiring you to reconnect your account. To prevent this, go to your Google Cloud Console under APIs & Services > OAuth consent screen, and change the Publishing status of your app from "Testing" to "In Production" (no verification is needed).

= What happens to my data when I delete the plugin? =

Nothing is deleted unless you turn on **Delete data on uninstall** under **Gallery for Google Photos > Settings**. With it on, deleting the plugin removes its settings and your saved Google credentials. Your galleries and the photos in your Media Library are never deleted. While Gallery for Google Photos Pro is installed, nothing is deleted, because Pro uses the same settings.

= Where can I get support? =

You can post your questions on the [support forum here](https://wordpress.org/support/plugin/embed-google-photos/)

= Where do I report security bugs found in this plugin? =

Please report security bugs found in the source code of the Gallery for Google Photos plugin through the [Patchstack Vulnerability Disclosure Program](https://patchstack.com/database/vdp/). The Patchstack team will assist you with verification, CVE assignment, and notify the developers of this plugin.


== Screenshots ==

1. Gallery block settings in the editor sidebar.
2. Connect Google Photos in the Authorization sidebar, then pick photos or add a shared album. (Auto-sync in this picture is a Pro feature. Shared album photos always stay on Google Photos in the free plugin.)
3. Gallery Templates: import a ready-made design in one click. (The All / Free / Pro filter in this picture is in Pro.)
4. Layout panel: Grid, Masonry, Carousel and Memories (Stories). (The Mosaic layout and Frontend Filter in this picture are Pro features.)
5. Search Bar settings: voice search, autocomplete, highlighted matches and year chips. (Advanced Search in this picture is a Pro feature.)
6. Lightbox settings: captions, thumbnails, download, share buttons and slideshow. (Show EXIF, Skin, Frontend Filter, Per-Image Links and Album Auto-Sync in this picture are Pro features.)

== Changelog ==

= 1.6.0 - 31 December, 2026 =
* Security: Answers from Google and the template server are checked and cleaned before they are stored, used or shown.
* Security: Photo text and IDs saved in a gallery can no longer add a script to its links. Update recommended.
* Security: Colors in block settings accept only colors, so a saved value can no longer load a file from another site.
* Security: Only users who can edit posts can list galleries in the REST API.
* Security: The Google access token is not sent along if a photo or video download is redirected to another host.
* Security: Translations of the dashboard texts can no longer add a script.
* Fixed: Unexpected answers from Google or the template server, and malformed requests, no longer cause a PHP error or an import that never ends.
* Fixed: Importing photos no longer stops with an error on hosts where WordPress cannot write files directly, and long videos use less memory.
* Fixed: Save & Sync no longer removes photos and their alt texts when Google sends only a part of a big shared album.
* Fixed: An import that fails, or brings only some of the photos, now shows a message; Cancel stops it, and changes made while an album loads are kept.
* Fixed: Theme colors of any name, and gradients on the Load More button, sort menu and count badge, are shown.
* Fixed: A link to a photo opens that photo with Load More, pages, search or sorting; "View all" shows all photos; Download saves photos of a shared album.
* Fixed: Opening a post no longer changes its galleries, and a gallery shows when a speed plugin loads its script late.
* Fixed: Photos that share an ID, and gallery settings imported from another gallery, no longer mix up two photos or two galleries.
* Fixed: A failed Google token renewal waits five minutes before the next try, and "Connected" is no longer shown after Google ended the access. An access token saved by versions 1.0.1 to 1.0.7 is removed.
* Fixed: Year buttons and voice search work in the expandable search bar, its suggestions are visible, and light search text stays readable while typing.
* Fixed: Videos are centered in the lightbox, and without controls they can be started on a touch screen.
* Fixed: Column Gap in % or em works in the carousel, zoom on hover works with Ken Burns, a border width of 0 removes the border, and the lightbox keeps the order of a looping carousel.
* Fixed: Photos without an alt text use their title.
* Fixed: The same gallery or template twice on a page no longer shares its colors.
* Fixed: Photo titles with quotes, HTML entities or square brackets no longer leave a gallery blank.
* Fixed: A wrong value in hand-edited block code, such as a number as a photo title, no longer stops the block in the editor.
* Fixed: Numbered page buttons follow the button's typography, padding and border when you change them.
* Fixed: Notice and console error on the Widgets screen, right-to-left styles, and deleting two copies of the plugin in one bulk action.
* New: The shortcode also works as [bpgpb_google_photos]; [google_photos] keeps working.
* Improved: The block is named "Gallery for Google Photos", like the plugin. Galleries you already made keep working.
* Improved: The Template Library shows an error with a "Try again" button when something cannot be loaded or imported.
* Improved: Lightbox, video player and "Load More" texts, and the names of the device buttons in the editor, can be translated.
* Improved: Carousel, lightbox and video player styles no longer reach other plugins' elements; border widths below 1px are shown; new block and menu icon, dashboard picture and Pricing page.
* Removed: Lock and crown icons, unused styles and unused code.
* Updated: Swiper 14.6.0, bpl-tools 3.2.1, Immer 11.2.26 (one copy) and React Router 7.18.8; the readme credits the bundled icons.

= 1.5.0 - 13 December, 2026 =
* New: PeekBox lightbox, replacing Fancybox.
* New: Favorite templates are saved per user.
* Improved: The free plugin stays active alongside the Pro plugin.
* Improved: The Template Library connects to the template server only after an administrator clicks Connect.
* Improved: Only administrators can connect a Google account and add photos.
* Improved: Settings are kept on uninstall unless "Delete data on uninstall" is turned on.
* Improved: Renamed to "Gallery for Google Photos" in the admin menu and editor.
* Fixed: Block styles no longer affect the rest of the page.
* Fixed: Gallery posts are no longer locked to a single block.
* Updated: Swiper 14.5.0 (security fix), Immer 11.2.14, Plyr 3.8.5, React Router 7.18.7.
* Removed: Freemius SDK, seasonal sale notices, the Font Awesome font files, Axios and unused code.
* Requires: WordPress 6.6 or later, PHP 7.4 or later.

= 1.3.3 - 2 December, 2026 =
* Admin page updates.

= 1.3.2 - 17 November, 2026 =
* Admin notice updates.

= 1.3.1 - 18 October, 2026 =
* New: Gallery Templates – ready-made gallery templates in the editor toolbar.
* New: Add a shared Google Photos album to a gallery. Paste the album link and click Save & Sync — no Google Client ID or Client Secret needed.
* New: Shared album photos load straight from Google and use no space on your server.
* Improved: Without a Client ID and Client Secret the block now shows the album link first, with a short note that "Select from Google Photos" needs them.
* Improved: Short video tutorials — a "▶" link at the bottom of the main settings panels opens that feature's 25-second video on YouTube.

= 1.3.0 - 18 July, 2026 =
* Update: Compatibility with the Pro plugin.
* Security: sanitized the per-image link (blocks javascript: URIs) and hardened album-URL fetching against SSRF.
* Improved: added uninstall cleanup for stored credentials/tokens; removed retired Library-API dead code.
* New: Live search bar with voice search, autocomplete (titles + dates), highlighted matches, live result count, and year filter chips — each toggleable.
* New: Visual filter presets (Grayscale, Sepia, Vintage, Warm, Cool) with an optional reveal-original-on-hover transition.
* New: Focal point crop control — set one crop focus for all images with a live preview, plus an optional per-image override.
* New: Ken Burns motion — adjustable continuous zoom / pan on images.
* New: Meta overlay — show each photo's date and dimensions on hover.
* New: Frontend sort dropdown (Newest / Oldest / Random), photo count badge, and preview limit with a "View all" button.
* New: Lightbox social share buttons (Facebook / X / Pinterest / Copy link) and deep-link to a photo via the URL.
* New: Optional download button in the lightbox toolbar.
* New: Import / Export gallery configuration as JSON.
* New: Memories / Stories layout.

= 1.2.2 - 16 July, 2026 =
* Minor bug fix.

= 1.2.1 - 14 July, 2026 =
* Important: Google retired the old Photos Library API, so older galleries may stop showing images. Now uses Google's new Photos Picker — reconnect your account and re-select your photos (they import into your Media Library and keep working).
* New: video support, Grid/Masonry/Carousel layouts, Load More & Pagination, captions, and image aspect-ratio & border controls.
* Performance/SEO: lazy-load with blur placeholder, responsive images (srcset), Schema.org image markup, and per-image alt text.
* Security: fixed a stored XSS in the lightbox; made Google credentials (Client ID/Secret/Refresh Token) write-only and server-side only; closed the earlier OAuth token exposure.
* Improved: redesigned authorization flow; resolved all Plugin Check findings; documented external services and bundled third-party libraries.

= 1.0.9 - 28 Dec, 2024 =
* Frontend useAjax use.

= 1.0.8 - 12 Dec, 2024 =
* Extra code remove.

= 1.0.7 - 8 Dec, 2024 =
* Some issues problem.

= 1.0.6 - 27 Nov, 2024 =
* No publicly documented resource for your compressed content
* Undocumented use of a 3rd Party / external service

= 1.0.5 - 21 Nov,24 =
* Trademark issues solved

= 1.0.4 - 9 Oct, 2024 =
* Solved the problem where album list images were not found.

= 1.0.3 - 12 sept, 2024 =
* Fixed the popup image resolution.

= 1.0.2 - 16 July, 2024 =
* Load more button update.

= 1.0.1 - 18 May,2024 =
* Authorization issues fixed.

= 1.0.0 =
* Initial Release


== Upgrade Notice ==

= 1.6.0 =
Security release: fixes a script injection through saved gallery text and checks answers from Google and the template server more strictly. Please update. Galleries you already made need no changes.

= 1.5.0 =
New PeekBox lightbox, an opt-in Template Library, and a dashboard that sends no requests on its own. Plugin data is now kept on uninstall unless you turn on "Delete data on uninstall".

== Source Code ==

You can find the source code, report bugs, and contribute to the development of this plugin on our GitHub repository:
[**Gallery for Google Photos on GitHub**](https://github.com/bPlugins/new-embed-google-photos)

The JavaScript and CSS in `build/` are compiled from the `src/` folder, which is included in the plugin download and in the GitHub repository. [The source of this version](https://github.com/bPlugins/new-embed-google-photos/tree/v1.6.0/src) is tagged `v1.6.0`. Versions before 1.5.0 were released before releases were tagged here: the [commit history](https://github.com/bPlugins/new-embed-google-photos/commits/main) holds the source of 1.2.1 to 1.3.1, and versions 1.0.0 to 1.0.9, 1.3.2 and 1.3.3 have no matching commit. To build the files yourself (Node.js 20.19 or newer):

1. In an empty folder, clone [new-embed-google-photos](https://github.com/bPlugins/new-embed-google-photos) at tag `v1.6.0` into a folder named `embed-google-photos`, and the shared bPlugins editor library [bpl-tools](https://github.com/bPlugins/bpl-tools/tree/93af000cb54068cdc6f34dc1281ecd9a879fc639) at commit `93af000cb54068cdc6f34dc1281ecd9a879fc639` (3.2.1) into a folder named `bpl-tools` next to it.
2. In the `bpl-tools` folder, run `npm install --omit=dev --legacy-peer-deps`.
3. In the `embed-google-photos` folder, run `npm ci`, then `npm run build`. The versions of the bundled libraries come from its `package-lock.json`.

The build uses [@wordpress/scripts](https://www.npmjs.com/package/@wordpress/scripts) 35 (webpack).

== External Services ==

This plugin connects to the following external services. Each one is contacted only for the reason described, and never just because the plugin is active. Requests made by your server carry the User-Agent `GalleryForGooglePhotos/<version>`, so your site's address is not sent in it.

= Google Photos (Google OAuth 2.0 + Google Photos Picker API) =

What it is and why it is used: This plugin is a Google Photos gallery. To let you pick photos and videos from your own Google Photos account and display them on your site, it connects to Google's APIs on your server. This connection only happens after you enter your own Google API credentials (Client ID, Client Secret, Refresh Token) in the plugin settings (see "When it happens" below); it is required for picking photos from your account.

Which endpoints are contacted and what data is sent:

* `oauth2.googleapis.com/token` — your Client ID, Client Secret and Refresh Token are sent to exchange them for a short-lived access token.
* `photospicker.googleapis.com/v1` — the access token is sent (as a Bearer token) to create a picker session, check its status, and list the media items you selected.
* `*.googleusercontent.com` — the access token is sent (as a Bearer token) to download each photo or video you selected, from the address the Picker API gives for it, into your own WordPress Media Library. The token is sent only to this Google host, over HTTPS.

When it happens: only in wp-admin, and only for an administrator: when they connect an account, when they click "Select from Google Photos", and, while an account is connected, when they open the block editor (the server then renews the access token from oauth2.googleapis.com if the last one, valid for about an hour, is running out; after a failed renewal it waits five minutes before the next try). Editors who are not administrators never trigger it. Google's picker page opens in the administrator's browser; every other request is made by your server, never by your visitors' browsers, and the OAuth credentials and tokens never reach the front end.

Your credentials and tokens are stored only on your own server (in your WordPress database) and are sent only to Google. This plugin does not transmit them to bPlugins or any other third party.

Google's terms and privacy policy:

* Terms of Service: https://policies.google.com/terms
* Privacy Policy: https://policies.google.com/privacy
* Google APIs Terms of Service: https://developers.google.com/terms

= Google Photos shared albums (photos.google.com) =

What it is and why it is used: The "Shared album link" option adds the photos of a public, link-shared Google Photos album to a gallery without any Google credentials. Album photos are not copied to your site; they are shown straight from Google's image servers.

* When: only when someone who can manage the site pastes an album link in the block editor and clicks "Save & Sync". Nothing is sent before that.
* What is sent: your server requests the album link you entered (`photos.app.goo.gl/…` or `photos.google.com/share/…`) to read the list of photos, and, for albums with more than 300 photos, sends the album's ID and key to Google's own paging endpoint (`photos.google.com/_/PhotosUi/data/batchexecute`). No Google account data, credentials or information about your users is sent.
* On the front end: galleries made from a shared album (and the demo galleries in the Template Library) load their images from `lh3.googleusercontent.com`. Like any image on another site, this tells Google the visitor's IP address and browser. Photos picked with "Select from Google Photos" are downloaded to your Media Library and load from your own site instead.
* Terms of Service: https://policies.google.com/terms — Privacy Policy: https://policies.google.com/privacy

= bPlugins Template Library (templates.bplugins.com) =

What it is and why it is used: The "Gallery Templates" button in the block editor shows ready-made gallery designs you can insert. The designs are stored on the bPlugins template server, so the list is fetched from there.

* When: the library is off until a site administrator clicks "Connect" on the library's first screen. After that, it is contacted only while someone browses the library in the editor or clicks Import. "Disconnect" turns it off again, and deleting the plugin with "Delete data on uninstall" turned on removes the choice.
* What is sent: the plugin's name and version, the template type, category, results range and any search words you type. Which templates you import or mark as favorites is not sent; favorites stay on your site. Requests are made by your server with the plugin's own User-Agent, so your site's address is not sent, and nothing about your posts, your users or your visitors is sent. The template thumbnails load in your browser from the bPlugins server.
* Endpoint: `templates.bplugins.com/wp-json/gutenberg-templates/v1/`
* Terms of Service: https://bplugins.com/terms-of-service/ — Privacy Policy: https://bplugins.com/privacy-policy/

= Plugin dashboard links (bPlugins, YouTube, Freemius checkout) =

Used only on the plugin's own dashboard page (Gallery for Google Photos > Help & Demos) and the editor's help links, while an administrator has them open. Nothing is loaded on your site's front end.

* No request is sent on its own: the dashboard's pictures, and the plans, prices and features on the Pricing and Feature Comparison pages, all ship with the plugin.
* A site is contacted only when you click a link to it: the documentation, demos, support and refund policy on bplugins.com, a Facebook group, reviews on wordpress.org, and tutorial videos on youtube.com, each opening in a new tab. The tutorial video on the Welcome page shows a picture that ships with the plugin; clicking it opens the video on youtube.com. Like any web page you open, this tells that site your IP address and browser.
* Checkout: nothing loads until you click a Buy button. Each Buy button is a plain link that opens the Freemius checkout at `https://checkout.freemius.com` in a new tab; the link carries only the plan, the number of sites and the billing cycle. What you type there goes to Freemius and the payment provider you choose.
* Terms: https://bplugins.com/terms-of-service/, https://www.youtube.com/t/terms and https://freemius.com/terms/ — Privacy: https://bplugins.com/privacy-policy/, https://policies.google.com/privacy and https://freemius.com/privacy/

= Lightbox share buttons (Facebook, X, Pinterest) =

If you turn on "Social Share Buttons" for the lightbox, visitors see share buttons in it. Nothing is loaded from these sites until a visitor clicks a button; the click opens the site's share page in a new tab with the address of the page (and photo) being shared.

* Facebook — Terms: https://www.facebook.com/terms.php — Privacy: https://www.facebook.com/privacy/policy/
* X (Twitter) — Terms: https://x.com/en/tos — Privacy: https://x.com/en/privacy
* Pinterest — Terms: https://policy.pinterest.com/en/terms-of-service — Privacy: https://policy.pinterest.com/en/privacy-policy

= Voice search (the browser's speech recognition) =

Used only when "Voice Search" is turned on for a gallery's search bar and a visitor clicks its microphone button. The plugin uses the speech recognition built into the visitor's browser (the Web Speech API) and sends nothing itself. Some browsers, such as Google Chrome, send the recorded speech to their own speech service to turn it into text; the result stays in the page as the search words.

* Google (Chrome) — Terms: https://policies.google.com/terms — Privacy: https://policies.google.com/privacy

= Schema.org vocabulary (https://schema.org) =

What it is and why it is used: On the frontend the plugin outputs Schema.org "ImageObject" structured data (JSON-LD) for each gallery image so search engines such as Google can better understand and index your images (Google Images / rich results, improving SEO).

What data is sent: None. The address "https://schema.org" appears only as the standard `@context` identifier inside the JSON-LD markup — it is a vocabulary name, not a network request.

Terms & privacy: https://schema.org/docs/terms.html

== Third-Party Libraries ==

= Swiper 14.6.0 =
* **Source:** https://swiperjs.com/
* **GitHub:** https://github.com/nolimits4web/swiper
* **License:** MIT – https://github.com/nolimits4web/swiper/blob/master/LICENSE
* **Purpose:** Provides the "Carousel" gallery layout — a touch-enabled slider with autoplay, loop, navigation arrows and pagination dots.

= Plyr 3.8.5 =
* **Source:** https://plyr.io/
* **GitHub:** https://github.com/sampotts/plyr
* **License:** MIT – https://github.com/sampotts/plyr/blob/master/LICENSE.md
* **Purpose:** A simple, accessible HTML5 media player used to play gallery videos inside the lightbox. Its icon sprite and blank video ship in `assets/plyr/`, so nothing loads from cdn.plyr.io. Plyr's default addresses (its files on `cdn.plyr.io`, the YouTube and Vimeo players, its YouTube title lookup on `noembed.com` and its advertising add-ons) are taken out of the bundle when it is built.

= PeekBox 1.1.1 =
* **Source / GitHub:** https://github.com/bPlugins/peekbox (docs: https://bplugins.github.io/peekbox/)
* **License:** MIT – https://github.com/bPlugins/peekbox/blob/main/LICENSE
* **Purpose:** The lightbox that opens photos and videos in a full-screen viewer. It loads nothing from other sites. The plugin gives it only gallery photos and video players, so its YouTube, Vimeo and Google Maps embed addresses are taken out of the bundle when it is built.

= Immer 11.2.26 =
* **Source:** https://immerjs.github.io/immer/
* **GitHub:** https://github.com/immerjs/immer
* **License:** MIT – https://github.com/immerjs/immer/blob/main/LICENSE
* **Purpose:** Enables safe, immutable updates of block settings inside the Gutenberg editor.

= React Router (react-router-dom) 7.18.8 =
* **Source:** https://reactrouter.com/
* **GitHub:** https://github.com/remix-run/react-router
* **License:** MIT – https://github.com/remix-run/react-router/blob/main/LICENSE.md
* **Purpose:** Client-side routing for the plugin's admin "Help & Demos" dashboard.

= Font Awesome Free (icons) =
* **Source:** https://fontawesome.com – by Fonticons, Inc.
* **License:** CC BY 4.0 – https://creativecommons.org/licenses/by/4.0/
* **Purpose:** Some SVG icons in the editor, dashboard and Template Library, a few of them moved or resized. No font files.

= Feather, Lucide and Material Design Icons =
* **Feather:** https://github.com/feathericons/feather – Copyright (c) 2013-2023 Cole Bemis – MIT – https://github.com/feathericons/feather/blob/main/LICENSE
* **Lucide:** https://github.com/lucide-icons/lucide – Copyright (c) Lucide Icons and Contributors – ISC – https://github.com/lucide-icons/lucide/blob/main/LICENSE
* **Material Design Icons:** https://github.com/google/material-design-icons – Google – Apache 2.0 – https://github.com/google/material-design-icons/blob/master/LICENSE
* **Purpose:** Some SVG icons, a few of them changed.

= bpl-tools v3.2.1 =
* **Source / GitHub:** https://github.com/bPlugins/bpl-tools
* **License:** GPL-2.0-or-later – https://www.gnu.org/licenses/gpl-2.0.html
* **Purpose:** Shared utility library providing admin dashboard components and common Gutenberg editor controls.
* **Changed here:** the Template Library is built from `src/template-library/free/`: copies of bpl-tools' `TemplateLibrary/index.js` and its `Modal`, `Sidebar`, `Templates` and `Portal` components with this plugin's own container ID and without the Free/Pro access state and filter, the Pro badge and the pricing link, because this plugin lists only templates it can import. The build step `StripTemplateAccessCss` in `webpack.config.js` removes the matching styles (`.sidebarAccess`, `.toPricing`, `.is-pro`, `.templateProBadge`) from `build/template-library.css`, `DropUnusedCss` removes shared styles this plugin does not use, and the padlock in `Consent.js` becomes an info icon.
* **External Services:** None on its own. See "Plugin dashboard links" under External Services.
