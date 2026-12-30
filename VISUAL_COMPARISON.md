# STAGE — Visual Comparison: Smartraveller Reference vs Implementation

## Primary Visual Reference
**Shot:** https://dribbble.com/shots/27445972-Smartraveller-Public-Transport-Mobile-App-UI-UX-Design
**Designer:** UXOrbit Technology
**Supplied screenshot:** three mobile screens (Home, Plan your journey, Journey tracking) dated 26 Dec 2026.

The previous purple Subway Ticket reference (Nurun Nabi) has been retired and is no longer used as a design target.

### Reference palette → STAGE palette
| Reference (Smartraveller) | STAGE adaptation |
| --- | --- |
| Blue/cyan hero | Deep green `#0E7544` → `#0A5C35` gradient with `#16E065` glow |
| White rounded surfaces | White (`#FFFFFF`) light / `#111A16`–`#16211C` dark elevated |
| Light grey-blue canvas | `#F3F6F4` light / `#070D0B` dark |
| Green arrival text | Signal green `#00B84C` light / `#2BD985` dark |
| Blue route badge | Soft indigo route-number pill (secondary data accent) |
| Amber transfer badge | Soft amber vehicle/transfer pill |

### Reference patterns preserved
1. **Home:** full-bleed coloured hero with greeting and vehicle illustration on right; overlapping white two-field origin/destination card with dotted connector; "Recently searched" heading + white rounded list card with circular icons and dividers; floating bottom nav with tinted active pill.
2. **Plan your journey:** coloured header with back/title/utility control and translucent selector panel with swap button; "Suggested Routes" section with ETA-led white cards showing walk → route → vehicle badges, depart stage, travel/walk/transfers and fare status.
3. **Journey tracking:** large interactive map at top with back control, overlapping rounded sheet with summary, vertical step-by-step rail timeline (origin, walking segment, boarding, stops, alighting/final destination), green rail line and endpoint markers.

### Honesty constraints
- No live vehicle tracking or real-time matatu arrival claims: all times are labelled "Est." and derived from walking estimate + static demo travel-time ranges.
- No numeric fare is displayed for unverified demo routes.
- No per-stop arrival times are invented because the demo dataset has none.
- No transfer is shown where the demo route data has none ("Direct route · no transfers listed").

See `REDESIGN_PLAN.md` for the complete screen-by-screen plan.

## Implementation & verification snapshot (27 Dec 2026)

### Web (captured at 390×844, light + dark)
Captured with Playwright from the running Vite app with zero console/page errors:

- `Home` — `/tmp/opencode/sm-light-home.png`, `/tmp/opencode/sm-dark-home.png`
- `Plan your journey` — `/tmp/opencode/sm-light-plan.png`, `/tmp/opencode/sm-dark-plan.png` (+ full-page captures)
- `Journey tracking` — `/tmp/opencode/sm-light-track.png`, `/tmp/opencode/sm-dark-track.png` (+ full-page captures)
- Supporting tabs — `stages`, `saved`, `profile` in both themes
- Desktop overview (>768px) still renders the split planner/map workspace (`/tmp/opencode/desktop-overview.png`)

Theme checks: Dark toggle persists through reload (`stage.web.theme.v2`), and `System` follows the OS colour scheme.

### Mobile React Native mirror
The same Smartraveller visual layer is mirrored in `apps/mobile` using shared theme/smart tokens, `expo-linear-gradient`, `react-native-svg` and the shared estimate helpers:

- Full-bleed green Home hero with matatu SVG, overlapping search card, recent/suggested places card.
- Plan screen with green selector header, swap, suggested routes and ETA route cards.
- Stage details/tracking with map hero, overlapping sheet, summary, vertical timeline, collapsible walking steps/stops and sticky Save + Start walking navigation.
- Supporting screens use the shared green `SmartScreenHeader` with full-bleed scrolling bodies; bottom nav is hidden on journey tracking.
- Honesty labels match web: "Est. arrival", "Fare not verified", "Estimated from demo travel ranges, not live", no live vehicle tracking claims.

Verification run:

- `npm run typecheck` — pass
- `npm test` — 15/15 pass
- `npm run build:web` — pass
- `npx expo export --platform android` (in `apps/mobile`) — Android bundle exported successfully


## Final component-system verification (28 Dec 2026)

### Reusable system
- The 10 shared components are mirrored across `apps/web/src/components/journey/` and `apps/mobile/src/components/journey/`, integrating the Smartraveller anatomy into Home, Route Results, Journey Details and supporting screens.
- Token contract is shared from `STAGE_COMPONENT_TOKENS` / `getStageComponentTheme` and mirrored to CSS variables (`--stage-*`) for light and dark. On React Native, `COMPONENT`, `COMPONENT_ICON` and `getSmartComponentTheme` provide the same values.
- Iconography is Phosphor-only: `@phosphor-icons/react@2.1.10` on web and `phosphor-react-native@3.0.6` on mobile, both MIT. Regular weight is used for ordinary actions/information; Fill is used for selected nav tabs and saved/bookmarks. See `docs/DESIGN_SYSTEM.md` and `docs/ASSET_LICENSES.md`.

### Final visual QA (390×844, Playwright)
Captured after the component/Phosphor refactor with zero console or page errors in both themes:

| Screen | Light | Dark |
| --- | --- | --- |
| Home | `/tmp/opencode/final-light-home.png` | `/tmp/opencode/final-dark-home.png` |
| Route Results (Plan / Suggested Routes) | `/tmp/opencode/final-light-results.png` | `/tmp/opencode/final-dark-results.png` |
| Journey Details | `/tmp/opencode/final-light-details.png` | `/tmp/opencode/final-dark-details.png` |

Full-page captures are saved alongside as `final-{light,dark}-{home,results,details}-full.png`.

Visual checks completed on the captures:
- Home: green hero readable without text/art overlap (subtitle shortened to "Welcome to STAGE."), white rounded search card with circular pin/ring rail, circular green recent-place rows with hairline dividers, floating nav with soft green active pill and Fill icon for active Home.
- Route Results: green plan header with translucent selector + circular swap, white route cards with ETA column, circular walking/bus mode indicator, soft indigo route / amber vehicle pills, fare meta shows "Fare not verified" rather than invented data, active Search tab icon uses Fill.
- Journey Details: full-bleed map top with back circle, route pill and zoom controls; overlapping rounded sheet with grab handle, ETA + transport summary, tokenised estimate alert card, vertical timeline rail with circular nodes (origin, bus, alight flag, destination), booking/stage detail cards, sticky Save (Fill when saved) + primary navigation bar.
- Light/dark parity verified for surfaces, borders, selected states, alert tones, map canvas and icon contrast.
- Build/type checks re-run: `npm run typecheck`, `npm test` (15/15), `npm run build:web`, `npx expo export --platform android`.

## Component-system screenshots (29 Dec 2026)

Fresh Playwright captures of the shared design system in the running Vite app, saved in `docs/screenshots/`:

| Screen | Light | Dark |
| --- | --- | --- |
| Mobile Home (390×844) — hero, Untitled UI avatar, search card, recent rows, floating nav with Fill active icon | `docs/screenshots/mobile-light-home.png` | `docs/screenshots/mobile-dark-home.png` |
| Mobile Results (390×844) — plan header + selector, route option cards, mode pills, fare honesty | `docs/screenshots/mobile-light-results.png` | `docs/screenshots/mobile-dark-results.png` |
| Mobile Details (390×844) — map sheet, alert card, timeline, sticky action bar | `docs/screenshots/mobile-light-details.png` | `docs/screenshots/mobile-dark-details.png` |
| Mobile Profile (390×844) — avatar identity card, theme segmented control | `docs/screenshots/mobile-light-profile.png` | `docs/screenshots/mobile-dark-profile.png` |
| Desktop Overview (1440×980) | `docs/screenshots/desktop-light-overview.png` | `docs/screenshots/desktop-dark-overview.png` |
| Desktop Profile (1440×980) — avatar identity panel, theme options | `docs/screenshots/desktop-light-profile.png` | `docs/screenshots/desktop-dark-profile.png` |

Prompted theme values were verified as `data-theme="daylight"` and `data-theme="night"`; the Home and Profile avatar images loaded (`complete && naturalWidth > 0`); Playwright recorded zero console/page errors in both themes. All 12 PNGs are project-owned captures of the STAGE app (2.1 MB total) and include no third-party UI kit files.
