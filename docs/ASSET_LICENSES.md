# STAGE Asset and Licence Record

**Last reviewed:** 29 Dec 2026

This record covers iconography, fonts, map assets and downloaded files used by
the Smartraveller-inspired redesign and journey component system. Only
commercially permissible assets are included; complete third-party UI kits are
not copied or redistributed.

## Downloaded / package assets

| Asset | Where used | Version | Licence | Source | Record |
| --- | --- | --- | --- | --- | --- |
| Phosphor Icons for React | `apps/web` via `@phosphor-icons/react` | `2.1.10` | MIT | https://github.com/phosphor-icons/react | Installed via npm; package metadata verified `license: MIT` in `apps/web/node_modules/@phosphor-icons/react/package.json`. No icon files are vendored or redistributed outside the package dependency. |
| Phosphor Icons for React Native | `apps/mobile` via `phosphor-react-native` | `3.0.6` | MIT | https://www.npmjs.com/package/phosphor-react-native (repo: `github.com/duongdev/phosphor-react-native`) | Installed via npm; package metadata verified `license: MIT` in `apps/mobile/node_modules/phosphor-react-native/package.json`. |
| Untitled UI avatar — Phoenix Baker | `apps/web/public/avatars/untitled-ui-phoenix-baker.png` and `apps/mobile/src/assets/avatars/untitled-ui-phoenix-baker.png` (Home greeting and Profile identity) | Downloaded 29 Dec 2026; resized locally from 640×640 to 256×256 PNG | Free for personal and commercial use; no attribution required. Untitled UI states the avatar library is sourced from Unsplash and Pexels and may not be repackaged as another UI kit, theme or template. | https://untitledui.com/images/avatars/transparent/phoenix-baker (library page: https://www.untitledui.com/avatars) | A single placeholder avatar image is stored locally for offline web/RN rendering. Not a UI kit, theme or template redistribution; all other avatars from the library were not downloaded. Licence terms verified in the Untitled UI avatar FAQ on 29 Dec 2026. |
| Inter (Expo font package) | `apps/mobile` via `@expo-google-fonts/inter` | `0.4.2` | MIT AND OFL-1.1 | https://github.com/expo/google-fonts | Installed via npm; metadata verified in `apps/mobile/node_modules/@expo-google-fonts/inter/package.json`. Inter typeface is SIL Open Font License 1.1. |
| Inter + JetBrains Mono web fonts | `apps/web/index.html` via Google Fonts stylesheet | Web font service | SIL Open Font License 1.1 | https://fonts.googleapis.com (Inter, JetBrains Mono) | Loaded at runtime by URL, not bundled/redistributed in the repository. |
| MapLibre GL JS stylesheet | `apps/web/index.html` via unpkg/jsdelivr | `4.7.1` | BSD-3-Clause | https://unpkg.com/maplibre-gl@4.7.1/dist/maplibre-gl.css (fallback jsDelivr) | Loaded at runtime from CDN. MapLibre also used on React Native via `@maplibre/maplibre-react-native` (BSD-3-Clause). |
| OpenFreeMap map style/tiles | Journey map + walking navigation | Runtime service | Open data/style (OpenFreeMap; map data © OpenStreetMap contributors, ODbL) | https://openfreemap.org | Used through existing `mountStageMapLibre` integration; no map tiles are stored in the repository. |

## Project-authored assets (no third-party download)

| Asset / file | Purpose | Provenance |
| --- | --- | --- |
| `apps/web/src/components/MatatuIllustration.tsx` and mobile `TransportIllustration.tsx` | Original vector Nairobi matatu illustration for the Home hero | Authored as code in this repository; no external image file downloaded. |
| Map schematic SVGs in `MobileJourneyTracking.tsx` / `JourneyMapSchematic` | Offline fallback walking schematic | Authored inline as original SVG paths in this repository. |
| `apps/web/public/favicon.svg`, PWA icons (`icon-192.png`, `icon-512.png`, `icon-maskable-512.png`, `apple-touch-icon.png`, `favicon-32x32.png`) | STAGE app icon/branding | Pre-existing STAGE project assets; not downloaded from third-party UI kits or icon libraries during this work. |
| `apps/mobile/src/assets/icon.png`, `adaptive-icon.png` | Android app icon | Pre-existing STAGE project assets; not downloaded during this work. |
| `apps/web/src/assets/landing/*.png` and `apps/mobile/src/assets/landing/*.png` | Pre-existing landing page decorative art | Pre-existing repository assets added before this redesign (see git history commit `386f6ac`); no new raster art was downloaded during this work. |

## Explicit exclusions

- No Smartraveller source files, screenshots, fonts, icons or UI kit components from the Dribbble reference are redistributed. The reference was used only for layout/visual direction.
- No complete third-party UI kit is checked in or redistributed.
- `lucide-react` was removed from `apps/web` and `@expo/vector-icons` was removed from `apps/mobile`; no other icon family is imported in app source.
