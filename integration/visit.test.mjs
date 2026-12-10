import assert from 'node:assert/strict';
import test from 'node:test';
import { createVisitService } from './visit.mjs';

const minute = 60_000;
const date = '2026-12-10T08:00:00Z';
const activity = {
  id: 'demo-tari',
  destinationId: 'ubud',
  title: 'Lokakarya Tari Bali',
  status: 'PUBLISHED',
  startAt: '2030-06-15T02:00:00Z',
  endAt: '2030-06-15T04:00:00Z',
  isSample: true,
  registrationOpen: true,
  spotsLeft: 12,
};

function setup({ events = [activity], initial = date, visitUrl = 'https://nusajejak.stei.site/' } = {}) {
  const requests = [];
  const state = { now: Date.parse(initial), nusaStatus: 200 };
  const visit = createVisitService({
    now: () => state.now,
    nusaVisitUrl: visitUrl,
    fetcher: async (url, options) => {
      requests.push({ url, headers: options.headers, signal: options.signal });
      return Response.json({ id: 'ubud', isSample: true, events }, { status: state.nusaStatus });
    },
  });
  return { visit, state, requests };
}

test('loads the mapped event from NusaJejak over a read-only request', async () => {
  const { visit, requests } = setup();
  const result = await visit('demo-ubud');
  assert.equal(result.status, 'available');
  assert.equal(result.event.title, 'Lokakarya Tari Bali');
  assert.equal(result.event.sample, true);
  assert.equal(result.event.url, 'https://nusajejak.stei.site/');
  assert.equal(requests.length, 1);
  assert.equal(requests[0].url, 'https://nusajejak.stei.site/api/destinations/ubud');
  assert.equal(requests[0].headers['X-API-Key'], undefined);
  assert.ok(requests.every(({ signal }) => signal instanceof AbortSignal));
});

test('unmapped slugs make no partner requests', async () => {
  const { visit, requests } = setup();
  for (const slug of ['demo-rumah-tenun', '__proto__', 'constructor']) {
    assert.equal(await visit(slug), null);
  }
  assert.equal(requests.length, 0);
});

test('skips ended, unpublished, other-location and invalid schedule entries', async () => {
  const { visit } = setup({ events: [
    { ...activity, startAt: '2025-01-01T08:00:00Z', endAt: '2025-01-01T10:00:00Z' },
    { ...activity, status: 'DRAFT' },
    { ...activity, destinationId: 'another-place' },
    { ...activity, startAt: 'invalid' },
  ] });
  assert.equal((await visit('demo-ubud')).status, 'empty');
});

test('returns a temporary unavailable state when NusaJejak has no cached response', async () => {
  const { visit, state } = setup();
  state.nusaStatus = 502;
  assert.deepEqual(await visit('demo-ubud'), { status: 'unavailable', event: null });
});

test('coalesces simultaneous reads and marks fallback data stale until its cache expires', async () => {
  const { visit, state, requests } = setup();
  await Promise.all([visit('demo-ubud'), visit('demo-ubud')]);
  assert.equal(requests.length, 1);
  await visit('demo-ubud');
  assert.equal(requests.length, 1);
  state.now += 6 * minute;
  state.nusaStatus = 503;
  const result = await visit('demo-ubud');
  assert.equal(result.event.stale, true);
  assert.equal(result.event.fetchedAt, new Date(date).toISOString());
  assert.equal(result.event.registrationOpen, null);
  assert.equal(result.event.spotsLeft, null);
  state.now += 60 * minute;
  assert.equal((await visit('demo-ubud')).status, 'unavailable');
});

test('hides events expired since they entered cache and ignores untrusted link hosts', async () => {
  const { visit, state } = setup({
    initial: '2030-06-15T03:59:00Z',
    visitUrl: 'https://nusajejak.stei.site.example.com/',
  });
  assert.equal((await visit('demo-ubud')).event.url, null);
  state.now += 2 * minute;
  assert.equal((await visit('demo-ubud')).status, 'empty');
});
