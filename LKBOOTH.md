# LK Booth fork notes

Fork of photobooth-frontend used by LK Booth booths. Everything LK-specific is off unless
`uisettings.lkbooth_guest_ui` is true (photobooth-app fork RayzerDev/photobooth-app), so the
upstream UI stays the default.

## LK-specific code
- `src/components/lkbooth/`: guest flow (attract, format, frame carousel, capture, countdown,
  approval, result, idle screen with LK Booth slide and ads from `/userdata/lkbooth_ads/ads.json`).
- `lkFilters.ts` / `LkFilterPicker.vue`: look of the photo just taken (color, black and white, vintage), on the result screen.
  The booth agent sends the new version to the online gallery. The album has no filter button: anyone could change any photo.
- `src/util/streamTap.ts` + hooks in `streamRenderer.ts` / `PreviewStream.vue`: small copies of the
  single preview stream for live slots (no second stream). The idle screen closes the liveview.
- `collage/CollageCanvas.vue`: `#photo` slot; `IndexPage.vue`, `MainLayout.vue`,
  `GalleryDetailPage.vue`: `v-if` on the flag.
- `src/css/lkbooth.scss`, `public/fonts/lkbooth/`, `LK_*` i18n keys.
- Translations added for strings that were hard-coded upstream (fetch_api, ItemNotAvailableError,
  MediaItem*Viewer, RouteAfterTimeout, GalleryDetailPage, ...); `src/boot/i18n.js` exports the instance.

## When merging upstream
- `src/i18n/locales/*.json` are synced by Crowdin upstream: keep the `LK_*` keys and the added
  fr-FR translations.
- Regenerate API types on Linux (Windows adds camera-group noise).
- Build with `npm run build` (distDir `../photobooth-app/src/web/frontend`), then commit the bundle in
  the photobooth-app fork and pin that commit in lk_booth (`src/config/photobooth-app-version.json`,
  `docker/booth-sim/Dockerfile`, CI `booth-app-contract`).
