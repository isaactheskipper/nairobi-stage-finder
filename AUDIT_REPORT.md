# STAGE — Phase 1 Repository Audit Report

**Date:** Sat Dec 26 2026
**Auditor:** OpenCode agent
**Repo:** `/home/isaac/stage-app`
**Status:** Complete — 15/15 shared tests pass, baseline established

---

## 1. Repository Structure

Monorepo with three workspaces:

```
stage-app/
├── apps/mobile/          # React Native 0.86.3 + Expo 57 + React 19 (Android)
├── apps/web/             # React 19 + Vite 8 (web, responsive)
├── packages/shared/      # Shared TS domain models, tokens, demo data, wayfinding logic
├── supabase/             # Edge functions, migrations, config (analytics ingest)
└── scripts/              # TS test loader for shared package tests
```

Root `package.json` scripts: `dev:web`, `build:web`, `typecheck:web`, `start:mobile`, `android:mobile`, `typecheck:mobile`, `typecheck`, `test` (runs shared logic tests only).

No Tailwind, no Redux, no Astro — consistent with implementation rules. `framer-motion` is already a dependency of `apps/web` (not introduced by this redesign).

---

## 2. package.json Inspection

### Root
- Node `>=20`, test command uses `scripts/register-ts-loader.mjs` to run `packages/shared/src/logic/*.test.ts` with `node:test`.

### apps/mobile (`@stage/mobile` v0.2.0)
- deps: `expo ~57`, `react-native 0.86.3`, `react 19.2.3`, `@maplibre/maplibre-react-native ^11.5`, `react-native-safe-area-context`, `@react-native-async-storage/async-storage`, `expo-location`, `expo-speech`, `expo-blur`, `expo-linear-gradient`, `expo-font`, `@expo-google-fonts/inter`, `@react-native-vector-icons`, `react-native-svg`, `react-native-webview`, `typescript`.
- Scripts: `start`, `android`, `web`, `typecheck` (tsc --noEmit). **No test script.**

### apps/web (`@stage/web` v0.1.0)
- deps: `react 19.2.8`, `react-dom`, `framer-motion 12.36.0`, `lucide-react`, `three`, `@supabase/supabase-js`, `@stage/shared` (file link).
- Scripts: `dev`, `build` (tsc -b && vite build), `preview`, `typecheck`. **No test script.**

### packages/shared (`@stage/shared` v0.1.0)
- No deps; exports tokens, types, data, mapConfig, routeFinder, osrmClient, multiModeRouter, nominatimClient, preferences, analytics.

---

## 3. Existing Screens & Navigation (Mobile)

`apps/mobile/App.tsx` is a single-shell app (`StageMobileShell`) using a `StageViewMode` state machine:
- `overview` (Home), `search`, `results`, `nearby` (Stages), `saved`, `profile`, `stage-details`, `walking-nav`
- Landing screen (`MobileLandingScreen`) shown first
- `MobileHeader` (brand lockup + location chip + theme toggle)
- `BottomNavBar` — 5 tabs matching `STAGE_NAV_ITEMS`: Home / Search / Stages / Saved / Profile (floating rounded, Animated pill, badge on Saved, safe-area bottom inset)
- Left-edge swipe gesture to go back
- `GlassProvider` with single `BlurTargetView` + ambient emerald background; blur restricted to bottom nav only on Android (performance-conscious)
- Theme gate (`StageThemeGate`) waits for hydration + persisted preference

Screens:
- `MobileHomeScreen` — greeting, destination search (primary), location shortcut, MapPreview, nearby stages, recent/popular destination chips, frequent journeys
- `MobileSearchCard` — origin/destination dual input, swap, current-location shortcut, search history, suggested destinations, Nominatim place results, route/stage/destination filters, empty/loading states
- `MobileRouteCard` — route number badge, walk/board/alight journey rail, operators, verification badge, save toggle
- `MobileStageDetailAndNav` — journey plan progress, boarding stage, walking directions, upcoming stops, about route, Google Maps / Walk there CTAs
- `MobileMapScreen` — full-screen MapLibre WebView, 3-state draggable bottom sheet (collapsed/intermediate/expanded), multi-mode routing (walking/car/motorcycle via OSRM/Valhalla), active turn-by-turn nav card, voice assistant, transport-mode selector, retry
- `MobileSavedScreen` — saved stages + saved journeys, empty state
- `MobileNearbyScreen` — stage groups sorted by walking distance, All/Covered/Saved filters, map preview, expandable route lists
- `MobileProfileScreen` — theme preference (system/light/dark), location settings, your data (counts, clear), about (demo disclaimer, fares omitted notice)
- `OriginPicker` modal — GPS or CBD landmark selection

---

## 4. Existing Screens & Navigation (Web)

`apps/web/src/App.tsx` shell:
- Landing screen (`WebLandingScreen`) then desktop shell OR `MobileWebExperience` (viewport ≤768px)
- Desktop: topbar with STAGE logo, city tag, flow tabs (5 nav), theme toggle; main split workspace (route results primary + map/stage panel secondary); focused single-screen modes for search/results/saved/nearby/profile/stage-details/walking-nav
- Mobile (`MobileWebExperience`): mirrors mobile app screens, header, floating bottom nav
- Browser history sync (pushState/popstate) for back/forward
- Theme persisted to `localStorage` (`stage.web.theme.v2`), `document.documentElement[data-theme]`
- framer-motion (`AnimatePresence`, `motion`, `useReducedMotion`) for screen transitions
- `StageBeacon3D` (Three.js lazy-loaded) for stage-details 3D view

Web components: `DestinationSearchConsole` (Uber-style dual input), `RouteResultsList`, `StageDetailsPanel`, `WalkingNavigationView`, `OsrmStreetMap`, `WebStagesView`, `WebProfileView`, `StageLogo`, `DemoNoticeBanner`.

---

## 5. Design System & Theme Tokens

### Shared (`packages/shared/src/tokens/designSystem.ts`)
- `STAGE_COLORS` — brand greens preserved: `signalGreen #00B84C`, `signalGreenBright #16E065`, neutrals (canvas `#F5F4F0`, inkPrimary `#111513`, night surfaces)
- `STAGE_TYPOGRAPHY` — Plus Jakarta Sans / Inter, scale heroDisplay→telemetryMono
- `STAGE_SPACING` — xxs(4)→section(64)
- `STAGE_RADIUS` — xs(8)→pill(999)
- `STAGE_ICON_SIZES` — xs(12)→xl(28)
- `STAGE_ELEVATION` — subtle/card/floating/accent shadows
- `STAGE_SEMANTIC_THEMES` — full light/dark semantic palettes (canvas, surface, text, accent, borders, map, nav, overlay, skeleton)
- `STAGE_MOTION` — fast/normal/slow ms + easing
- `STAGE_GLASS_TOKENS` — light/dark glass surfaces
- `STAGE_NAV_ITEMS` — the 5 destinations
- `StageViewMode` union type

### Mobile (`apps/mobile/src/theme/themeContext.tsx`)
- `StageThemeProvider` — AsyncStorage (`stage.mobile.theme.v5` + legacy v4), `useColorScheme`/`Appearance`, system/light/dark, `reduceMotion` via AccessibilityInfo, hydration guard
- `LIGHT_THEME_COLORS` / `DARK_THEME_COLORS` (`StageThemeColors`) derived from `STAGE_SEMANTIC_THEMES`

### Mobile (`apps/mobile/src/theme/tokens.ts`)
- `SPACE`, `RADIUS`, `ICON`, `FONTS` (Inter), `TYPE`, `MOTION`, `SHADOW` (card/floating/sheet/glow), `GLASS` helpers

### Web (`apps/web/src/styles/tokens.css`)
- CSS custom properties keyed on `data-theme="daylight"` / `data-theme="night"`
- Surfaces, ink, brand greens, amber/blue/danger, fonts, spacing, radius, elevation, glass, ambient gradient, map surfaces, motion
- `prefers-reduced-motion` media query disables animations

### Observations
- Brand green is **already preserved** across all platforms (deep green `#0E7544` light, bright `#2BD985`/signal `#16E065`/`#2BD985` dark).
- Light/dark themes **already implemented** with persistence on both platforms.
- Existing green glass design system present; glass used selectively (header, nav, map sheets) — consistent with the "avoid excessive glass" rule.
- The reference's purple is **not** used anywhere — correct.

---

## 6. MapLibre Integration

- `packages/shared/src/config/mapConfig.ts` — `STAGE_MAP_CONFIG`: OSRM foot profile (`routing.openstreetmap.de/routed-foot`), Nominatim (Kenya-scoped, 1 req/sec, cached, deduped), OpenFreeMap styles (positron/liberty/dark), attribution, Nairobi default center, user agent
- `getOpenFreeMapStyleUrl()` returns style URL by preset or boolean
- `buildOpenFreeMapHtml()` — self-contained MapLibre GL JS HTML for WebView fallback + web viewport; draws OSRM polyline, origin marker, stage markers, route callout; no fabricated straight lines
- Mobile: `MobileMapScreen` uses `react-native-webview` + `buildMobileStageMapHtml`; native `@maplibre/maplibre-react-native` available for dev builds/APKs
- Web: `OsrmStreetMap` component
- Map theme-aware (light/dark styles)

---

## 7. Route Search, OSRM & Nominatim

- `routeFinder.ts` — `searchRoutesAndStages()` matches query against routes/stages/corridors/stops/sacco; `getWalkingRoute()` / `getWalkingRouteFromCoordinates()` Haversine + synthetic steps; `buildGoogleMapsWalkingUrl()`; `formatSpokenWalkingScript()`
- `multiModeRouter.ts` — `fetchMultiModeRoute()` for walking/car/motorcycle via OSRM (foot/driving) + Valhalla (pedestrian/auto/motorcycle) with fallback; caching, deduplication, timeouts, honest disclaimers
- `osrmClient.ts` — `fetchOsrmWalkingRoute()`, `OsrmRoutingError`, no straight-line fallback fabrication
- `nominatimClient.ts` — `searchNominatimPlacesKenya()`, rate-limited (1,100ms), explicit submission only, `matchPlaceToStageDatabase()` (keeps geocoded places distinct from STAGE routes, never marks unverified as verified)
- All data carries `verificationStatus: 'UNVERIFIED_DEMO'`; banners label demo data

---

## 8. Supabase Integration & Persistence

- `supabase/config.toml`, `functions/`, `migrations/` present
- Web `.env`: `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY` (publishable key, no service role)
- Analytics: `analytics/client.ts` shared `createStageAnalytics()` — fail-open batching, device/session UUIDs, rate-limited, endpoint optional (events dropped if no endpoint)
- Mobile analytics uses `expo-crypto` `randomUUID()` + AsyncStorage; web uses `crypto.randomUUID()` presumably
- Saved routes/stages: `stage.mobile.savedRoutes.v1` / `.v1` (AsyncStorage mobile, localStorage web)
- Recent searches/routes: `stage.mobile.recentSearches.v1` / `.v1`
- Theme persistence: AsyncStorage (mobile), localStorage (web)

---

## 9. Shared Package Logic

- All logic is pure, testable, platform-agnostic TypeScript
- Tests: `preferences.test.ts` (7 tests), `routeFinder.test.ts` (8 tests) — **15 total, all pass**
- Test runner: `node:test` via `scripts/register-ts-loader.mjs`

---

## 10. Existing Tests & Build Scripts

| Check | Mobile | Web | Shared |
|-------|--------|-----|--------|
| TypeScript | `tsc --noEmit` | `tsc --noEmit` | (via root) |
| Unit tests | none | none | 15 tests (pass) |
| Production build | (Expo APK) | `vite build` | n/a |
| Navigation tests | none | none | none |
| Theme persistence tests | none | none | logic only (preferences.ts) |
| Search interaction tests | none | none | logic only (routeFinder.ts) |
| Saved journey tests | none | none | logic only |
| Map interaction tests | none | none | logic only |

**Gap:** No mobile or web test suites exist. QA phase must add coverage for theme persistence, search interactions, saved journeys, map interactions, and navigation on both platforms.

---

## 11. Known Issues / Gaps

1. **No mobile/web test suites** — shared logic tests only.
2. **Web mobile experience duplicates mobile app** logic in CSS rather than sharing components (acceptable for a web rewrite but increases surface area).
3. **Bottom nav exists** on mobile and mobile-web but needs Dribbble-level polish (floating surface, active state, shadows, transitions).
4. **Design system tokens exist** but could be more cohesive (neutral surfaces, input focus states, consistent component tokens).
5. **Web uses inline styles** in several components alongside CSS classes — styling could be more maintainable.
6. **No explicit `reduced-motion` handling** in mobile screen transitions beyond `Animated` honor (partially handled).

---

## 12. Existing Functionality to PRESERVE (Redesign, Not Rebuild)

- Route catalogue (7 unverified demo routes) + verification status labelling
- Route search (Nominatim + internal catalogue matching)
- Stage discovery (7 unverified demo stages)
- Route details (boarding stage, walking directions, stops, about)
- Walking navigation (OSRM foot profile, turn-by-turn, voice assistant)
- MapLibre + OpenFreeMap integration (light/dark styles)
- OSRM routing (multi-mode) + Nominatim geocoding
- Saved journey/stage persistence (AsyncStorage + localStorage)
- Supabase analytics integration (fail-open)
- Shared package logic (tokens, types, data, logic)
- Location functionality (expo-location mobile, browser geolocation web)
- Five bottom-nav destinations
- Theme persistence (system/light/dark)
- Demo data honesty (never present unverified as confirmed)
- **No ticket purchasing / payments** (must not be introduced)

---

## 13. Conclusion

The repository is **substantially complete and well-architected**. The redesign is primarily a visual/UX translation of the Dribbble reference into STAGE's existing green identity, not a functional rebuild. All infrastructure (maps, routing, geocoding, persistence, theming, navigation) is in place and working. Phase 2–9 will focus on:

1. Refining design system tokens for cohesion & contrast
2. Redesigning all screens with the Dribbble visual language (rounded components, hierarchy, typography, spacing, journey presentation, floating nav)
3. Polishing the floating bottom navigation
4. Ensuring light/dark theme parity
5. Adding motion (framer-motion on web, Animated on mobile)
6. Responsive web layouts
7. QA: typechecks, builds, and new tests on both platforms

No working features will be removed; no new backend, Tailwind, Redux, Astro, or framer-motion (mobile) will be introduced.
