import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { validateDataset } from '../scripts/data-validate.mjs';
import { dataVersionFor, upsertRecords } from '../scripts/seed-utils.mjs';
const base = {
  skills: [{ id: 'known_skill' }],
  programs: [],
  mappings: [
    { courseTitle: 'Course', sourceUrl: 'source', mappings: [{ skillId: 'known_skill' }] },
  ],
  careers: [],
};
test('accepts a mapping to a declared skill', () => assert.deepEqual(validateDataset(base), []));
test('rejects a misspelled skill id', () =>
  assert.ok(
    validateDataset({
      ...base,
      mappings: [{ ...base.mappings[0], mappings: [{ skillId: 'knwon_skill' }] }],
    }).some((e) => e.includes('unknown skill id knwon_skill')),
  ));
test('keeps non-official course ideas tied to a program and separate from official courses', () => {
  const program = {
    slug: 'program-a',
    sourceUrl: 'source',
    courses: [{ title: 'Official Course', semester: 1, creditHours: 3 }],
  };
  const courseIdeas = {
    'program-a': [{ title: 'Suggested Topic', rationale: 'A possible area to discuss.' }],
  };
  assert.deepEqual(validateDataset({ ...base, programs: [program], courseIdeas }), []);
  assert.ok(
    validateDataset({
      ...base,
      programs: [program],
      courseIdeas: { 'program-b': courseIdeas['program-a'] },
    }).some((e) => e.includes('unknown program program-b')),
  );
  assert.ok(
    validateDataset({
      ...base,
      programs: [program],
      courseIdeas: {
        'program-a': [{ title: 'Official Course', rationale: 'A possible area to discuss.' }],
      },
    }).some((e) => e.includes('duplicates an official course')),
  );
});
test('all UOL program entries have courses in every semester', async () => {
  const slugs = [
    'associate-degree-embedded-systems',
    'bet-information-security',
    'bs-artificial-intelligence',
    'bs-computer-engineering',
    'bs-computer-science',
    'bs-cybersecurity',
    'bs-data-science',
    'bs-electrical-engineering',
    'bs-embedded-systems',
    'bs-information-engineering-technology',
    'bs-robotics-and-ai',
    'bs-software-engineering',
  ];
  for (const slug of slugs) {
    const program = JSON.parse(
      await readFile(new URL(`../data/seed/programs/${slug}.json`, import.meta.url), 'utf8'),
    );
    const semesters = new Set(
      program.courses.map((course) => course.semester).filter(Number.isInteger),
    );
    assert.deepEqual(
      [...semesters].sort((a, b) => a - b),
      Array.from({ length: program.durationSemesters }, (_, i) => i + 1),
      slug,
    );
  }
});
test('links the BS AI entry to the UOL Robotics and AI roadmap without claiming a separate credit total', async () => {
  const [ai, robotics] = await Promise.all(
    ['bs-artificial-intelligence', 'bs-robotics-and-ai'].map(async (slug) =>
      JSON.parse(
        await readFile(new URL(`../data/seed/programs/${slug}.json`, import.meta.url), 'utf8'),
      ),
    ),
  );
  assert.deepEqual(ai.courses, robotics.courses);
  assert.equal(ai.sourceUrl, robotics.sourceUrl);
  assert.equal(ai.totalCreditHours, null);
  assert.equal(ai.needsReview, true);
  assert.match(ai.description, /not evidence of a distinct standalone BS AI curriculum/);
});
test('repeating the seeder upserts leaves the same database state', async () => {
  const store = new Map();
  const collection = {
    async replaceOne(filter, doc) {
      store.set(JSON.stringify(filter), structuredClone(doc));
    },
  };
  const rows = [
    { slug: 'program-a', title: 'Program A' },
    { slug: 'program-b', title: 'Program B' },
  ];
  const version = dataVersionFor(rows);
  const records = rows.map((x) => ({ ...x, dataVersion: version }));
  const key = (x) => ({ slug: x.slug });
  await upsertRecords(collection, records, key);
  const once = JSON.stringify([...store]);
  await upsertRecords(collection, records, key);
  assert.equal(JSON.stringify([...store]), once);
  assert.equal(version, dataVersionFor(rows));
});
