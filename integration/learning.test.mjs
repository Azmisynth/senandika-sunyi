import assert from 'node:assert/strict';
import test from 'node:test';
import { createLearningService } from './learning.mjs';
import { createVisitService } from './visit.mjs';
import { buildLearningCards, getLearningTheme } from '../mobile/src/lib/familyLearning.mjs';

const skills = [
  { code: 'INSTRUCTIONS', maxLevel: 2 },
  { code: 'ENGAGEMENT', maxLevel: 1 },
  { code: 'COUNTING', maxLevel: 4 },
  { code: 'READING', maxLevel: 3 },
  { code: 'WRITING', maxLevel: 2 },
  { code: 'ROUTINE', maxLevel: 1 },
];

const groups = [
  ['arts', ['Ubud (demo)', 'Kotagede', 'Tenganan'], ['INSTRUCTIONS', 'ENGAGEMENT', 'COUNTING']],
  ['history', ['Museum KAA', 'Pulau Penyengat', 'Gunung Padang'], ['READING', 'WRITING', 'COUNTING']],
  ['traditions', ['Wae Rebo', 'Kampung Naga', 'Penglipuran', 'Baduy', 'Trunyan'], ['ROUTINE', 'INSTRUCTIONS', 'ENGAGEMENT']],
];

for (const [theme, names, codes] of groups) {
  test(`uses the correct three contextual activities and live levels for ${theme}`, () => {
    for (const title of names) {
      const destination = { title, review: 'Editorial detail', etiquette: 'Ask before taking photos.' };
      assert.equal(getLearningTheme(destination), theme);
      const cards = buildLearningCards(destination, theme, skills);
      assert.deepEqual(cards.map((card) => card.code), codes);
      assert.deepEqual(cards.map((card) => card.maxLevel), codes.map((code) => skills.find((skill) => skill.code === code).maxLevel));
      assert.ok(cards.some((card) => card.body.includes(title)));
      assert.ok(cards.some((card) => card.note === destination.review));
      assert.ok(cards.some((card) => card.note === destination.etiquette));
    }
  });
}

test('matches canonical slugs and avoids unrelated destinations or incomplete catalogs', () => {
  assert.equal(getLearningTheme({ title: 'Cultural tour', slug: 'demo-pulau-penyengat' }), 'history');
  assert.equal(getLearningTheme({ title: 'Bubud Market', slug: 'pasar' }), undefined);
  assert.deepEqual(buildLearningCards({ title: 'Ubud' }, 'arts', skills.slice(0, 2)), []);
});

test('NEX receives a fixed read-only request and the response exposes only allowed metadata', async () => {
  const getSkills = createLearningService({
    nexKey: 'test-key',
    fetcher: async (url, options) => {
      assert.equal(url, 'https://nex.stei.site/api/partner/skills');
      assert.equal(options.headers['X-API-Key'], 'test-key');
      assert.equal(options.body, undefined);
      return Response.json({ skills: [
        { code: 'INSTRUCTIONS', maxLevel: 2, privateField: 'ignored' },
        { code: 'ENGAGEMENT', maxLevel: 0 },
        { code: 'UNKNOWN', maxLevel: 1 },
      ] });
    },
  });
  assert.deepEqual(await getSkills(), { status: 'available', skills: [{ code: 'INSTRUCTIONS', maxLevel: 2 }] });
});

test('absent key skips NEX, and a service failure only affects learning', async () => {
  const noKey = createLearningService({ nexKey: '', fetcher: () => assert.fail('Unexpected request') });
  assert.deepEqual(await noKey(), { status: 'unavailable' });

  let status = 200;
  const getSkills = createLearningService({
    nexKey: 'test-key',
    fetcher: async () => Response.json({ skills }, { status }),
  });
  assert.equal((await getSkills()).status, 'available');
  status = 503;
  const getVisit = createVisitService({
    now: () => Date.parse('2026-12-10T08:00:00Z'),
    fetcher: async () => Response.json({ id: 'ubud', events: [{
      id: 'demo-tari', destinationId: 'ubud', title: 'Lokakarya Tari Bali', status: 'PUBLISHED',
      startAt: '2030-06-15T02:00:00Z', endAt: '2030-06-15T04:00:00Z',
    }] }),
  });
  const [learning, visit] = await Promise.all([getSkills(), getVisit('demo-ubud')]);
  assert.deepEqual(learning, { status: 'unavailable' });
  assert.equal(visit.event.title, 'Lokakarya Tari Bali');
});

test('a NusaJejak failure does not hide valid learning metadata', async () => {
  const getVisit = createVisitService({ fetcher: async () => Response.json({}, { status: 502 }) });
  const getSkills = createLearningService({
    nexKey: 'test-key',
    fetcher: async () => Response.json({ skills }),
  });
  const [visit, learning] = await Promise.all([getVisit('demo-ubud'), getSkills()]);
  assert.equal(visit.status, 'unavailable');
  assert.equal(learning.status, 'available');
});
