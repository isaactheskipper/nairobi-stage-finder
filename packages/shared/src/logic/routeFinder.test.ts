import test from 'node:test';
import assert from 'node:assert/strict';
import {
  NAIROBI_CBD_ORIGINS,
  NAIROBI_DEMO_ROUTES,
  NAIROBI_DEMO_STAGES,
} from '../data/nairobiDemoData.ts';
import {
  getOriginById,
  getStageById,
  getWalkingRoute,
  searchRoutesAndStages,
} from './routeFinder.ts';
import { STAGE_NAV_ITEMS, STAGE_SEMANTIC_THEMES } from '../tokens/designSystem.ts';

test('demo catalogue exposes origins, stages and routes', () => {
  assert.ok(NAIROBI_CBD_ORIGINS.length > 0);
  assert.ok(NAIROBI_DEMO_STAGES.length > 0);
  assert.ok(NAIROBI_DEMO_ROUTES.length > 0);
  assert.equal(getOriginById(NAIROBI_CBD_ORIGINS[0].id).id, NAIROBI_CBD_ORIGINS[0].id);
  assert.equal(getStageById(NAIROBI_DEMO_STAGES[0].id).id, NAIROBI_DEMO_STAGES[0].id);
});

test('empty query returns every demo route from the selected origin', () => {
  const results = searchRoutesAndStages('', NAIROBI_CBD_ORIGINS[0].id, 'ALL');
  assert.equal(results.length, NAIROBI_DEMO_ROUTES.length);
  for (const match of results) {
    assert.ok(match.walking.totalDistanceMeters >= 0);
    assert.ok(match.walking.estimatedMinutes >= 0);
    assert.ok(match.walking.steps.length > 0);
  }
});

test('route number search ranks the exact route first', () => {
  const results = searchRoutesAndStages('45', NAIROBI_CBD_ORIGINS[0].id, 'ALL');
  assert.ok(results.length > 0);
  assert.equal(results[0].route.routeNumber, '45');
});

test('destination search matches corridor and destination text', () => {
  const results = searchRoutesAndStages('Juja', NAIROBI_CBD_ORIGINS[0].id, 'ALL');
  assert.ok(results.length > 0);
  assert.ok(
    results.some((r) => r.route.destinationName.toLowerCase().includes('juja'))
  );
});

test('vehicle filter restricts results to the selected vehicle type', () => {
  const results = searchRoutesAndStages(
    '',
    NAIROBI_CBD_ORIGINS[0].id,
    'City Bus (33–60 Seater)'
  );
  assert.ok(results.length > 0);
  assert.ok(
    results.every((r) => r.route.vehicleType === 'City Bus (33–60 Seater)')
  );
});

test('custom GPS coordinates produce a GPS origin and walking route', () => {
  const coords = { lat: -1.2864, lng: 36.8172 };
  const results = searchRoutesAndStages('', NAIROBI_CBD_ORIGINS[0].id, 'ALL', coords);
  assert.ok(results.length > 0);
  assert.equal(results[0].origin.id, 'origin-gps');
  assert.equal(results[0].origin.name, 'Current GPS Location');
  assert.ok(results[0].walking.totalDistanceMeters >= 0);
});

test('walking route from an origin to a stage is deterministic', () => {
  const stage = NAIROBI_DEMO_STAGES[0];
  const a = getWalkingRoute(NAIROBI_CBD_ORIGINS[0].id, stage.id);
  const b = getWalkingRoute(NAIROBI_CBD_ORIGINS[0].id, stage.id);
  assert.deepEqual(a, b);
  assert.ok(a.steps.length >= 2);
});

test('shared navigation spec has the five required destinations', () => {
  assert.deepEqual(
    STAGE_NAV_ITEMS.map((item) => item.label),
    ['Home', 'Search', 'Stages', 'Saved', 'Profile']
  );
});

test('semantic themes define both light and dark palettes with brand greens', () => {
  for (const mode of ['light', 'dark'] as const) {
    const theme = STAGE_SEMANTIC_THEMES[mode];
    assert.ok(theme.canvas);
    assert.ok(theme.surface);
    assert.ok(theme.textPrimary);
    assert.ok(theme.accent);
  }
  assert.notEqual(
    STAGE_SEMANTIC_THEMES.light.canvas,
    STAGE_SEMANTIC_THEMES.dark.canvas
  );
});
