# Gallery SEO changelog (30 December 2026)

## 1–2. Images optimized and renamed
Photographs: 02–05. Designed graphics that feature you: 01, 06, 07, 08. File contents are unchanged.

| Old | New |
|---|---|
| `gallery-01.jpg` | `aashir-rajpoot-the-journey-poster-01.jpg` |
| `gallery-02.jpg` | `muhammad-aashir-abbas-yellow-suit-photo-02.jpg` |
| `gallery-03.jpg` | `aashir-rajpoot-waistcoat-portrait-03.jpg` |
| `gallery-04.jpg` | `muhammad-aashir-abbas-brick-wall-portrait-04.jpg` |
| `gallery-05.jpg` | `aashir-rajpoot-side-profile-photo-05.jpg` |
| `gallery-06.jpg` | `muhammad-aashir-abbas-freelance-services-graphic-06.jpg` |
| `gallery-07.jpg` | `muhammad-aashir-abbas-it-specialist-graphic-07.jpg` |
| `gallery-08.jpg` | `aashir-rajpoot-one-life-one-change-graphic-08.jpg` |

## 3. Gallery SEO
- New alt, title, caption and description for all 8, written from what each image shows.
- Person entity: added name, url, sameAs (copied from the homepage), images and the alternate names "Aashir Rajpoot" and "Aashir Abbas". Added a WebSite node.
- ImageObject: width, height and format added. A real photograph (02) is now the primary and social-share image.
- Updated meta description; added og:image:alt, og:type and Twitter image tags.

## 4. Sitemap
- 8 gallery image entries replaced with the new URLs, titles and captions; gallery lastmod updated.
- Added /hr-system (a public project linked from the homepage).
- Vlogs and Forums were already listed. noindex, admin and game pages were not added.

## 5. Indexing support
- `_redirects` (new): permanent redirects from old image URLs (Cloudflare only).
- `index.html`: only the 8 gallery image `src` paths changed.

## Deploy steps
1. Copy these files over the repository.
2. DELETE the old `gallery-01.jpg` to `gallery-08.jpg`. `gallery-05.jpg.png` is an unused duplicate; you may delete it too.
3. After deploying, open two or three new image URLs and one old URL to confirm it redirects.

## 6. Manual work in Google Search Console
- Verify the property (your homepage already has a verification tag).
- Submit `https://muhammadaashirabbas.aashirrajpoot757.workers.dev/sitemap.xml`.
- URL Inspection > Request indexing for `/`, `/gallery` and `/aboutus`.
- Later, check Pages indexing and Performance (search type: Image).
- Link to the portfolio from your Facebook, LinkedIn, Instagram, YouTube and GitHub profiles.

## Limits and open points
- No ranking or Google Images position is guaranteed; indexing can take weeks.
- Google ignores sitemap image:title, image:caption, priority and changefreq. Page text and alt text matter more. changefreq was not added.
- `service-worker.js` was not changed, so returning visitors may see the cached old gallery until its CACHE version is raised.
- The homepage copy of the gallery still has the old "photo N" captions.
- The spellings "ashirrajpoot" and "mohmmadashirabbas" were kept. Consider removing them if they look like keyword stuffing.
- Graphic 01 carries Netflix branding and "Coming soon"; consider removing it from the gallery.
- Graphics 06 and 07 appear to show contact details, which better image visibility will expose more widely.
- `forums.html` has no canonical tag (not changed).
- Not tested in a browser or on the live deployment.
