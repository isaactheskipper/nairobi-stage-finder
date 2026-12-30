# STAGE — Smartraveller Reference Redesign Plan

**Date:** 27 Dec 2026
**Primary reference:** https://dribbble.com/shots/27445972-Smartraveller-Public-Transport-Mobile-App-UI-UX-Design (UXOrbit Technology)
**Supplied reference screenshot:** `Pictures/Screenshots/Screenshot from 2026-12-26 21-09-13.png` (three phone screens: Home, Plan your journey, Journey tracking)
**Previous reference retired:** Purple Subway Ticket design (Nurun Nabi) — no longer followed.

## 1. Reference anatomy (from screenshot)

### Screen 1 — Home
- Full-bleed coloured hero (blue in reference → STAGE green) covering the top ~22% of the phone, rounded top corners in device frame.
- Greeting block left: small avatar, "Hello, Sarah 👋", "Welcome to SmartTraveller".
- Transport illustration on the right, bleeding to the right edge (bus/minibus).
- White rounded search card overlapping/touching the hero bottom, with two rows: pin + "Enter Start Point" and filled ring + "Enter Destination", joined by a vertical dotted line.
- "Recently searched" heading on light grey canvas.
- Single white rounded list card with ~6 rows: circular coloured pin icon, bold place name, grey secondary address, hairline dividers, generous row height (≥64px).
- Floating white bottom nav with active tab as a soft-tinted pill containing icon + label.

### Screen 2 — Plan your journey
- Coloured header occupies ~29% of screen with a top row: translucent circular back button, centred title "Plan your journey", right utility icon (calendar; STAGE uses theme toggle).
- Inside the coloured header: darker translucent rounded origin/destination panel with pin + origin, dotted connector, ring + destination, and a white circular swap button on the right.
- Body on light grey canvas: "Suggested Routes" heading, small date/time context line.
- White rounded route cards: left column green "Arriving" label + large green arrival time; right column walking icon + distance, chevron, vehicle icon + route-number badge (soft indigo), chevron, second badge (soft amber); "Departs from …" caption; divider; footer with "Travel {duration}" and "Fare {value}".

### Screen 3 — Journey tracking
- Top ~30% is an interactive map with back button overlay, route line, origin/destination markers.
- White sheet overlaps map with rounded top corners + grab handle.
- Summary block: green "Arriving" + time; right side walk → route badge → second badge, "Departs from …"; second row Travel + Fare.
- Divider, then vertical timeline:
  - left rail icons: location pin in tinted circle, dotted walk line with walking figure, vehicle badge, green vertical line with stop dots/checks, second vehicle badge, red destination dot.
  - right content: "Current location", "Walk 500m (5 mins)", boarding stage + time, "6 stops · 30 mins" with chevron, stop list, "Change bus" / transfer row, final destination + time.

## 2. Current implementation gaps (captured at 390×844)

| Area | Current | Reference / required |
| --- | --- | --- |
| Global header | White glass sticky bar with logo, location chip, theme button on every screen | Home hero owns branding; pushed screens get own coloured header; tracking has map + back button |
| Home hero | Pale mint background, eyebrow "HABARI, COMMUTER", dark title "Where to today?", no illustration | Saturated green hero, greeting, supporting line, matatu illustration on right |
| Home search | One destination search field + separate "My location" row | White two-field origin/destination card with pin + ring icons and dotted connector |
| Home body | Map preview, horizontal gradient destination cards, route cards | "Recently searched" heading + single white list card with circular icons and dividers |
| Bottom nav | Floating bar, active tab has icon only in tinted pill + label below | Floating white bar, active tab has soft-green pill wrapping icon + label |
| Plan screen | "Search" title, single search field, filter chips | "Plan your journey" green header, origin/destination selector + swap, Suggested Routes, arrival-time route cards |
| Route cards | Green numeric tile, destination title, boarding note, bookmark | ETA column + walk→route→vehicle leg row, depart/alight info, travel/walk/transfers/fare-unverified footer |
| Tracking screen | Text route-detail card stack, no map | MapLibre map top, overlapping sheet, summary panel, vertical rail timeline with walk/board/stops/alight/destination |
| Other tabs | White header + legacy page header | Consistent green header, white rounded cards, same tokens |
| Themes | Token system exists, can be preserved | Both themes supported; dark elevated charcoal/green surfaces, bright green accent |

## 3. Design tokens & branding
- Preserve STAGE greens: `#0E7544` deep, `#00B84C` signal, `#16E065` bright, `#2BD985` dark accent.
- Hero gradients: light `#0E7544 → #0A5C35` with `#16E065` glow; dark `#0A4D2E → #063d24` with brighter glow.
- Secondary route badge: soft indigo tint (as reference) for route number; vehicle badge: soft amber tint. This is a data badge accent, not brand colour.
- Neutrals: light canvas `#F3F6F4`, white cards; dark canvas `#070D0B`, elevated `#111A16` / `#16211C`.
- Font: existing Inter; tighter weights 700/800 for headings.

## 4. Screen-by-screen implementation plan

### Shared / infrastructure
1. Add `packages/shared/src/logic/journeyEstimate.ts`: derive estimated arrival/departure clock times from static walking minutes + parsed `travelTimeSummary` range. No invented live data, no per-stop times, no numeric fares for unverified routes.
2. Add new web stylesheet `apps/web/src/styles/smartraveller.css` loaded last; new `.sm-*` classes plus overrides for bottom nav, sheets, cards. Keep existing legacy CSS untouched for desktop/other flows.
3. New web components:
   - `MatatuIllustration.tsx` — original SVG Nairobi matatu illustration for hero.
   - `SmartRouteCard.tsx` — reference-style route option card used by Plan, results, saved.
   - `MobileJourneyTracking.tsx` — MapLibre map + overlapping sheet + vertical timeline; reuses `fetchMultiModeRoute` (OSRM) and `mountStageMapLibre`.
4. Update `MobileWebExperience.tsx`:
   - Remove global white header; render new top bars per view.
   - Rebuild Home, Plan (search), Stage details (tracking), and restyle Nearby/Results/Saved/Profile sections.
   - Hide bottom nav on tracking (`stage-details`) to match reference; keep back + bottom action bar.
   - Preserve origin picker, theme preference, saved routes/stages, recents, analytics, Nominatim search.
5. Mobile React Native:
   - Rewrite `MobileHomeScreen.tsx` to match hero + two-field search card + recent list (fix existing duplicate JSX bug).
   - Update `MobileSearchCard.tsx` to Plan your journey header/selector/route cards.
   - Update `MobileStageDetailAndNav.tsx` / journey tracking layout with map and vertical timeline.
   - Restyle `MobileNearbyScreen`, `MobileSavedScreen`, `MobileProfileScreen`, `MobileHeader`, bottom nav to the same system.
   - Keep MapLibre, OSRM, Nominatim, Supabase, analytics, voice assistant, saved journeys, location services untouched.

### Home (highest priority)
- Hero with logo + location chip + theme toggle row, avatar/greeting "Habari, commuter 👋" + "Welcome to STAGE", matatu SVG on right.
- White rounded search card overlapping hero: origin button (opens origin picker) and destination input, dotted connector, comfortable 60px rows.
- "Recently searched" list from persisted recents; when none, "Suggested places" derived from real route destinations (name + corridor/area). Circular green pin icon, bold title, grey subtitle, dividers.
- Compact demo-data note underneath.
- Floating bottom nav: Home / Search / Stages / Saved / Profile, active soft green pill.

### Plan your journey (search tab)
- Green header with back (to Home), title "Plan your journey", theme toggle.
- Translucent selector panel: origin button, destination input, swap button (swaps if destination matches a CBD origin; otherwise opens origin picker).
- Body: "Suggested Routes", context line date + "Estimated from demo travel times, not live".
- Route cards with ETA, walk distance, route-number badge, vehicle badge, depart stage, alight stop, travel duration, transfers "Direct", fare shown only if verified (otherwise "Fare not verified").
- Below: destination/stage/place exploration preserved (Nominatim on submit, filter pills, OSM rows/empty/loading).
- Sticky search submit via Enter.

### Journey tracking (stage-details)
- Top interactive MapLibre map (OSRM walking route to boarding stage, origin marker, board-stage marker; fallback vector grid if map fails).
- Overlapping rounded sheet: summary (Est. arrival, depart stage, route badges, Travel, Walk, Fare unverified, "not live tracking" note).
- Timeline: start location → walk line + walking steps (expandable) → board stage row with vehicle badge → stops list (collapsible, names only, no fake times) → "Direct route · no transfers" → alight row → destination.
- Sticky bottom action bar: Save and "Start walking navigation" (opens existing walking-nav screen).
- Keep bay description, verification note, Google Maps link as secondary detail.

### Other screens
- Nearby stages: green header, origin selector, map preview, filters, cards restyled to new white rounded system.
- Results: green header, filters, new route cards / stage cards.
- Saved: green header, saved journeys/stages with new cards, empty state.
- Profile: green header with avatar, white card sections, System/Light/Dark segmented control preserved.
- Origin sheet & modals: rounded sheet, green active states.

### Themes
- Verify light and dark screenshots for Home, Plan, Tracking, Nearby, Saved, Profile.
- Ensure hero text contrast, card surfaces, muted labels, borders, and badges adapt via tokens.

## 5. Verification
- `npm run typecheck` and `npm test`.
- Playwright screenshots at 390×844 for Home (light + dark), Plan, Tracking, supporting tabs.
- Visual comparison against reference crops; iterate on hero proportion, search card overlap, list density, card hierarchy, timeline rail before finishing.

## 6. Completion status (27 Dec 2026)

- Web Smartraveller layer: implemented in `apps/web` (`smartraveller.css`, `SmartHomeView`, `SmartPlanView`, `SmartRouteCard`, `MobileJourneyTracking`, `WebStagesView`, `WebProfileView`, `MatatuIllustration`) and verified with light/dark Playwright screenshots at 390×844. Desktop overview checked at 1440×980.
- Mobile React Native mirror: implemented in `apps/mobile` (`smartTokens`, `TransportIllustration`, `SmartScreenHeader`, rewritten `MobileHomeScreen`, `MobileSearchCard`, `MobileRouteCard`, `MobileStageDetailAndNav`; restyled `MobileNearbyScreen`, `MobileSavedScreen`, `MobileProfileScreen`; full-bleed shell in `App.tsx` with per-screen headers and tracking nav hidden).
- Shared helpers: `packages/shared/src/logic/journeyEstimate.ts` exported from the shared index; unit tests added for preferences/route search and existing 15 tests pass.
- Validation: `npm run typecheck`, `npm test`, `npm run build:web`, and Expo Android production bundle export all pass.


## 7. Premium component system and Phosphor iconography (28 Dec 2026)

### Reusable component library
Ten shared components now exist in both platforms (web `apps/web/src/components/journey/`, React Native `apps/mobile/src/components/journey/`):

1. `JourneySearchPanel` — home and plan origin → destination search panel.
2. `RecentDestinationRow` — circular pin row for recent/suggested places.
3. `JourneyOptionCard` — ETA-led route option card with travel/walk/transfers/fare footer.
4. `StageInformationCard` — stage directory/saved card with bookmark and expand toggle.
5. `JourneyTimeline` — vertical rail from starting point through boarding, stops and destination.
6. `JourneyMapSheet` — map-top + overlapping rounded sheet + sticky action bar.
7. `ServiceAlertCard` — tokenised info/warning/success/danger notice.
8. `FloatingBottomNavigation` — floating pill navigation; active tab uses soft green pill and Fill icon.
9. `LocationIndicator` — circular GPS/landmark indicator (hero chip and page card variants).
10. `TransportModeIndicator` — walk → bus → route badge → vehicle badge sequence.

Web integrations: `SmartHomeView`, `SmartPlanView`, `SmartRouteCard` compatibility wrapper, `MobileJourneyTracking`, `MobileWebExperience`. React Native integrations: `MobileHomeScreen`, `MobileSearchCard`, `MobileRouteCard` compatibility wrapper, `MobileStageDetailAndNav`, `MobileNearbyScreen`, `MobileSavedScreen`, `MobileProfileScreen`, `BottomNavBar`.

### Tokens
- Shared component contract in `packages/shared/src/tokens/designSystem.ts`: `STAGE_COMPONENT_TOKENS` and `getStageComponentTheme(mode)`.
- Web CSS variables in `apps/web/src/styles/tokens.css` for light (`:root, [data-theme="daylight"]`) and dark (`[data-theme="night"]`): card/sheet/nav surfaces, radii, spacing, icon sizes, typography sizes, selected/unselected states, alert tones and shadows.
- React Native accessors: `COMPONENT` / `COMPONENT_ICON` in `apps/mobile/src/theme/tokens.ts` and `getSmartComponentTheme(theme)` in `apps/mobile/src/theme/smartTokens.ts`.
- Full contract and component API documentation: `docs/DESIGN_SYSTEM.md`.

### Icons
- Web: `@phosphor-icons/react@2.1.10` (MIT); React Native: `phosphor-react-native@3.0.6` (MIT).
- Single icon family across web/mobile; adapters live in `apps/web/src/components/icons.tsx` and `apps/mobile/src/components/icons.tsx`.
- Regular weight for ordinary actions and informational glyphs; Fill weight for selected navigation and saved states.
- Removed `lucide-react` and `@expo/vector-icons`; no unrelated icon families remain in app source.
- Licence and asset records: `docs/ASSET_LICENSES.md`.

### Verification (28 Dec 2026)
- `npm run typecheck` — pass (web + mobile).
- `npm test` — 15/15 pass.
- `npm run build:web` — pass.
- `npx expo export --platform android` — Android bundle exported successfully after component integration.
- Playwright 390×844 captures, light + dark, zero console/page errors:
  - `/tmp/opencode/final-light-home.png`, `/tmp/opencode/final-dark-home.png`
  - `/tmp/opencode/final-light-results.png`, `/tmp/opencode/final-dark-results.png` (Route Results / Suggested Routes)
  - `/tmp/opencode/final-light-details.png`, `/tmp/opencode/final-dark-details.png` (Journey Details)
  - matching `*-full.png` full-page captures for each view.
