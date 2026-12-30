# STAGE Design System — Components, Tokens and Icons

**Last updated:** 29 Dec 2026

This document describes the shared 10-component journey UI system used by both
`apps/web` (React + Vite) and `apps/mobile` (React Native + Expo). The visual
language follows the Smartraveller reference (white/theme surfaces, rounded
cards, circular indicators, sparse borders, soft shadows) adapted to STAGE's
green brand (`#0E7544`, `#00B84C`, `#16E065`, `#2BD985`). No Smartraveller blue
is used as a primary colour.

## 1. Token contracts

### Shared source of truth
`packages/shared/src/tokens/designSystem.ts`

| Contract | Export | Purpose |
| --- | --- | --- |
| Semantic light/dark palettes | `STAGE_SEMANTIC_THEMES` | Canvas, surfaces, ink, accents, borders, inputs, map surfaces |
| Primitive scales | `STAGE_SPACING`, `STAGE_RADIUS`, `STAGE_ICON_SIZES`, `STAGE_ELEVATION` | Shared 4/8pt spacing, radii, icon sizes, elevation |
| Component tokens | `STAGE_COMPONENT_TOKENS` | Card/sheet/nav/alert radii and padding, component icon sizes, typography scale, light/dark surfaces, borders, selected/unselected states, alert tones, shadows |
| Resolved component theme | `getStageComponentTheme('light' \| 'dark')` | Returns the mode-resolved component contract for runtime use |

Component token groups:
- **Radius:** card `22`, compact card `16`, sheet `28`, control/button `16`, chip/indicator `pill`, icon button `12`, nav `24`, nav pill `pill`, badge `8`, alert `14`, timeline node `pill`.
- **Spacing:** screen `16`, card padding `15`, card gap `14`, stack `14`, row `10`, inline `6`, section top `20`, sheet x `18`, nav x/y `6`/`7`.
- **Icon sizes:** `xs 12`, `sm 14`, `md 16`, `lg 20`, `xl 24`, `hero 28`; weights `regular` (ordinary actions and informational glyphs) and `fill` (selected nav and saved states).
- **Typography:** eyebrow `10/13 800 +1.2`; card title `16.5/22 800`; small card title `14.5/19 700`; row title `14.5/19 700`; body `12.5/18 500`; meta `11.5/15 600`; button `14/19 800`; badge `11/14 800`; nav label `10.5/13 600`.
- **Surface/state/alert/shadow:** every colour/shadow is a `{ light, dark }` pair. Selected state is soft green tint with green text/icon; unselected is neutral surface with secondary ink. Alert tones: `info`, `warning`, `success`, `danger`.

### Web mapping
`apps/web/src/styles/tokens.css` mirrors the shared contract as CSS variables on
`:root, [data-theme="daylight"]` and overrides colour/state/shadow values under
`[data-theme="night"]`:

- Surfaces: `--stage-card-bg`, `--stage-card-bg-elevated`, `--stage-card-bg-muted`, `--stage-sheet-bg`, `--stage-nav-bg`.
- Radii/spacing: `--stage-card-radius`, `--stage-card-radius-compact`, `--stage-sheet-radius`, `--stage-control-radius`, `--stage-chip-radius`, `--stage-card-padding-x/y`, `--stage-card-gap`, `--stage-sheet-x`, `--stage-icon-btn-size`, `--stage-icon-disc-size`.
- State: `--stage-selected-{bg,border,text,icon}`, `--stage-unselected-{bg,border,text,icon}`.
- Alerts: `--stage-alert-{info,warning,success,danger}-{bg,border,fg,icon}`.
- Icons/type: `--stage-icon-{xs,sm,md,lg,xl,hero}`, `--stage-text-{eyebrow,card-title,card-meta,badge}-size`.

Theme preference is persisted in `localStorage` under `stage.web.theme.v2`
(`system`, `light`, `dark`) and resolves to `data-theme="daylight"` or
`data-theme="night"` on `<html>`.

### React Native mapping
- `apps/mobile/src/theme/tokens.ts`: `COMPONENT = STAGE_COMPONENT_TOKENS`, `COMPONENT_ICON = COMPONENT.icon`, plus existing `FONTS`, `SPACING`, `RADIUS`, `SHADOW` scales.
- `apps/mobile/src/theme/smartTokens.ts`: `getSmartComponentTheme(theme)` resolves the shared light/dark component theme from `useStageTheme()`.
- Theme preference is persisted under `stage.mobile.theme.v5` and also supports System / Light / Dark.

## 2. Reusable journey components (10)

Each component has a web implementation under `apps/web/src/components/journey/`
and a React Native mirror under `apps/mobile/src/components/journey/`.

| Component | Web | React Native | API summary |
| --- | --- | --- | --- |
| `JourneySearchPanel` | `JourneySearchPanel.tsx` | `JourneySearchPanel.tsx` | `variant: 'home' \| 'plan'`, `originLabel`, `onOpenOriginPicker`, `query`, `onQueryChange`, `onSubmit`, optional `onSwap`, labels/placeholders. Home renders white rounded card with pin/ring rail; plan renders translucent header selector with swap button. |
| `RecentDestinationRow` | `RecentDestinationRow.tsx` | `RecentDestinationRow.tsx` | `name`, `sub`, `onPress`, optional `icon`, `showDivider`. Circular green gradient pin disc + title/subtitle + hairline divider. |
| `JourneyOptionCard` | `JourneyOptionCard.tsx` | `JourneyOptionCard.tsx` | `match` (`SearchMatchResult`), `onPress`/`onSelectMatch`, `saved`, `onToggleSave`, optional `selected`, `now`, `compactAlight`. ETA column, `TransportModeIndicator`, depart/alight captions, Travel/Walk/Transfers/Fare footer, Fill bookmark when saved. |
| `StageInformationCard` | `StageInformationCard.tsx` | `StageInformationCard.tsx` | `title`, `subtitle`, `landmark`, `leading`, `meta`, children, `saved`/`onToggleSave`, `onPress`, `expanded`/`onToggleExpand`/`expandLabel`, `style`. Used by stages directory, route stage lists and saved stages. |
| `JourneyTimeline` | `JourneyTimeline.tsx` | `JourneyTimeline.tsx` | Journey labels/steps: start, walk distance/minutes/steps, departure, stage address/operators, route/vehicle badges, stop list + toggle, arrival/alight, destination/area. Vertical rail with origin/bus/alight/destination markers. |
| `JourneyMapSheet` | `JourneyMapSheet.tsx` | `JourneyMapSheet.tsx` | `map`, `children`, `actionBar`/`bottomBar`, optional `className`. Full-bleed map plus overlapping rounded sheet, grab handle and sticky action bar. |
| `ServiceAlertCard` | `ServiceAlertCard.tsx` | `ServiceAlertCard.tsx` | `tone: 'info' \| 'warning' \| 'success' \| 'danger'`, optional `title`, `icon`, `action`, children. Tokenised alert surfaces; web uses `role="note"` and `aria-hidden` icon disc. |
| `FloatingBottomNavigation` | `FloatingBottomNavigation.tsx` | `FloatingBottomNavigation.tsx` | `items` (`id`, `label`, `icon`, `active`, optional `badgeCount`, `onSelect`/`onPress`). Floating pill bar; active tab uses soft green pill + Phosphor **Fill** icon, inactive uses Regular. Web exposes `role="tablist"`/`role="tab"` with `aria-selected`; RN uses `accessibilityRole="tab"` + `accessibilityState`. |
| `LocationIndicator` | `LocationIndicator.tsx` | `LocationIndicator.tsx` | `label`, `isGpsActive`, `isGpsLoading`, `onPress`, optional `variant: 'hero' \| 'page'`, labels. Circular Crosshair/MapPin indicator; hero chip on Home, starting-point card in screen bodies. |
| `TransportModeIndicator` | `TransportModeIndicator.tsx` | `TransportModeIndicator.tsx` | `walkLabel`, `routeNumber`, `vehicleLabel`, optional `variant: 'card' \| 'summary'`. Walk footprints → bus icon → route badge (soft indigo) → vehicle badge (soft amber). |

Compatibility wrappers remain where earlier code imports old names:
`apps/web/src/components/SmartRouteCard.tsx` re-exports `JourneyOptionCard`;
`apps/mobile/src/components/MobileRouteCard.tsx` re-exports `JourneyOptionCard`
and its props as `MobileRouteCardProps`.

### Integration points
- Web: `SmartHomeView` (`JourneySearchPanel`, `LocationIndicator`, `RecentDestinationRow`), `SmartPlanView` (`JourneySearchPanel`), `MobileJourneyTracking` (`JourneyMapSheet`, `JourneyTimeline`, `ServiceAlertCard`, `TransportModeIndicator`), `MobileWebExperience` (`FloatingBottomNavigation`, `StageInformationCard`, `ServiceAlertCard`, `LocationIndicator`), route cards via `JourneyOptionCard`/`TransportModeIndicator`.
- React Native: `MobileHomeScreen`, `MobileSearchCard`, `MobileRouteCard` compatibility export, `MobileStageDetailAndNav` (via `JourneyMapSheet` + `JourneyTimeline`), `MobileNearbyScreen`, `MobileSavedScreen`, `MobileProfileScreen` (`ServiceAlertCard`), `BottomNavBar` (via `FloatingBottomNavigation`).

## 3. Iconography — Phosphor only

One icon family is used across web and mobile: **Phosphor**.

| Platform | Package | Version | Licence | Source |
| --- | --- | --- | --- | --- |
| Web | `@phosphor-icons/react` | `2.1.10` | MIT | https://github.com/phosphor-icons/react |
| React Native | `phosphor-react-native` | `3.0.6` (package repo `duongdev/phosphor-react-native`) | MIT | https://www.npmjs.com/package/phosphor-react-native |

Adapters:
- `apps/web/src/components/icons.tsx` wraps `@phosphor-icons/react`. Exports STAGE semantic icon names mapped to Phosphor components (e.g. `Home → House`, `Search → MagnifyingGlass`, `Bus → Bus`, `Footprints → Footprints`, `MapPin → MapPin`, `Navigation → NavigationArrow`, `Bookmark → Bookmark`, `Shield → Shield`, `AlertTriangle → Warning`). Call sites keep familiar names, while all rendering goes through Phosphor. Passing a non-`none` `fill` prop maps to `weight="fill"`; default weight is `regular`; size and colour defaults come from component tokens.
- `apps/mobile/src/components/icons.tsx` wraps `phosphor-react-native` behind a name-keyed `Icon` component (`name`, `size`, `color`, `weight`). All mobile call sites import `Icon as StageIcon` from this adapter. Legacy props such as `strokeWidth` are accepted for compatibility but ignored.

Weight rules:
- **Regular** — ordinary actions, navigation controls, informational transport/walking/location/time icons, alert icons.
- **Fill** — selected bottom-navigation tabs, saved/bookmarked states, and active primary indicators only.

Required categories are covered by the mapped set: navigation (`ArrowLeft`, `ChevronDown/Right/Up`, `Compass`, `Navigation`), location (`MapPin`, `Crosshair`, `Globe`), transport (`Bus`/`truck`, `Route`), walking (`Footprints`), journey directions (`CornerUpLeft`, `CornerUpRight`, `ExternalLink`), transfers (`Repeat`), time/duration (`Clock`, `CalendarClock`, `TrendingUp`), bookmarks (`Bookmark`), profile (`User`, `Users`), notifications (`Bell`), settings (`Settings`), search (`Search`), accessibility (`Accessibility`), service alerts (`Shield`, `ShieldCheck`, `AlertTriangle`, `Info`, `Check`).

Old icon dependencies were removed from application source and from
`apps/mobile/package.json`: no `lucide-react`, `@expo/vector-icons` or other
icon families remain.

## 4. Avatar usage

A single placeholder persona uses the free **Untitled UI avatar** library
(`phoenix-baker`) for identity surfaces where a person/commuter is represented:

- Web mobile Home hero greeting (`SmartHomeView`), web Profile identity
  (`WebProfileView` / `MobileWebExperience` mobile Profile).
- React Native `MobileHomeScreen` hero greeting and `MobileProfileScreen`
  identity card.

The same 256×256 transparent PNG is stored at
`apps/web/public/avatars/untitled-ui-phoenix-baker.png` and
`apps/mobile/src/assets/avatars/untitled-ui-phoenix-baker.png`. Avatars are
decorative (`alt=""` / `accessible={false}`) because the adjacent text carries
the identity, are clipped to the shared circular mask, and use the theme’s
green tint as fallback background. No account system or user-uploaded photo is
implied. Source and licence terms are recorded in `docs/ASSET_LICENSES.md`.

## 5. Accessibility and interaction notes

- Interactive elements retain button/tab roles and descriptive labels (`aria-label` on web; `accessibilityRole`/`accessibilityLabel`/`accessibilityState` on React Native). Bottom navigation announces selected tab state; bookmark buttons announce selected/pressed state.
- Decorative icons are hidden from assistive tech on web (`aria-hidden="true"`) where the adjacent text carries the meaning.
- Cards and controls use token contrast pairs for both themes; selected/unselected states are not colour-only (icons switch to Fill and background/border change).
- Touch targets for nav tabs, bookmark buttons, search actions, location chips and stage expand controls are at least 34–56px, with hit slop added on small icon buttons.
- `prefers-reduced-motion` is respected by the web shell and React Native theme context; transitions on new components collapse to none under reduced motion.
- No live vehicle tracking, invented stop times or unverified numeric fares were introduced; labels remain "Est. arrival", "Fare not verified" and the estimate alert uses `ServiceAlertCard`.

## 6. Honesty and removal of previous demo UI

Visible "Needs verification" / "Unverified stages" / demo notice boxes remain
removed from rendered screens. `apps/mobile/src/components/VerificationBadge.tsx`
and `apps/web/src/components/DemoNoticeBanner.tsx` still exist as unused files
for history but are not rendered. Honest estimate and fare wording is retained
through the alert card and fare meta labels.
