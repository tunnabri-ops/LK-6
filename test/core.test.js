'use strict';
const { test } = require('node:test');
const assert = require('node:assert');
const core = require('../src/core');

const GOOD = `We cut screening from 3 weeks to 6 days.\n\nThree changes did it:\n1. A paid work sample instead of a CV screen\n2. One scorecard for every interviewer\n3. Decisions within 24 hours\n\nThe surprise: fewer candidates, better hires.\n\nWhat part of your hiring process would you remove first?\n\n#hiring #engineering #startups`;
const BAD = "In today's fast-paced world, I'm thrilled to announce we leverage cutting-edge synergy to supercharge our journey!!! #a #b #c #d #e #f #g";

test('good draft scores higher than stock-phrase draft', () => {
  assert.ok(core.analyseDraft(GOOD).score > core.analyseDraft(BAD).score + 20);
});
test('score is 0-100 with five breakdown parts', () => {
  const r = core.analyseDraft(GOOD);
  assert.ok(r.score >= 0 && r.score <= 100);
  assert.deepStrictEqual(Object.keys(r.breakdown).sort(), ['clarity', 'hook', 'length', 'structure', 'voice']);
  assert.strictEqual(Object.values(r.breakdown).reduce((a, b) => a + b, 0), r.score);
});
test('stats count characters, words, hashtags, hook', () => {
  const r = core.analyseDraft(GOOD);
  assert.strictEqual(r.stats.characters, GOOD.length);
  assert.deepStrictEqual(r.stats.hashtags, ['#hiring', '#engineering', '#startups']);
  assert.strictEqual(r.stats.hook, 'We cut screening from 3 weeks to 6 days.');
});
test('cliches are found with suggestions', () => {
  const hits = core.findCliches(BAD).map((h) => h.phrase);
  assert.ok(hits.includes('leverage') && hits.includes('synergy'));
});
test('clean removes stock phrases and caps hashtags', () => {
  const r = core.cleanDraft(BAD);
  assert.ok(!/leverage|synergy|fast-paced/i.test(r.text));
  assert.ok((r.text.match(/#/g) || []).length <= 5);
  assert.ok(r.after > r.before);
  assert.ok(r.changes.length >= 3);
});
test('clean keeps the author meaning words', () => {
  assert.match(core.cleanDraft('We utilize Postgres daily.').text, /use Postgres daily/);
});
test('empty draft scores low with guidance', () => {
  const r = core.analyseDraft('');
  assert.ok(r.score < 30 && r.suggestions.length > 0);
});
test('over-limit comment is flagged', () => {
  const r = core.analyseDraft('x '.repeat(800), 'comment');
  assert.ok(r.suggestions.some((s) => s.includes('1250')));
});
test('readability: simple text beats dense text', () => {
  assert.ok(core.readability('The cat sat. The dog ran.').flesch >
    core.readability('Utilization of multifaceted organizational methodologies necessitates comprehensive evaluation.').flesch);
});
test('variants use only supplied points, three formats', () => {
  const v = core.variantsFromNotes({ topic: 'remote hiring', points: ['work samples beat CVs', 'decide within 24 hours'], audience: 'founders' });
  assert.deepStrictEqual(v.map((d) => d.format), ['lesson', 'story', 'question']);
  for (const d of v) assert.ok(d.text.includes('work samples beat CVs') || d.text.includes('Work samples beat CVs'));
});
test('variants refuse to invent points', () => {
  assert.throws(() => core.variantsFromNotes({ topic: 'x', points: ['only one'] }), /at least 2 points/);
  assert.throws(() => core.variantsFromNotes({ points: ['a', 'b'] }), /topic is required/);
});
test('headlines fit 220 chars and rank skill headlines first', () => {
  const h = core.headlineOptions({ role: 'Backend developer', skills: ['Node', 'Postgres'], outcome: 'ship reliable APIs', audience: 'startups' });
  assert.ok(h.length >= 3 && h.every((x) => x.characters <= 220));
  assert.ok(h[0].score >= h[h.length - 1].score);
});
test('comment drafts carry the user point, no generic praise', () => {
  const c = core.commentDrafts({ point: 'scorecards removed most bias in our loop', question: 'how do you calibrate' });
  assert.strictEqual(c.length, 3);
  assert.ok(c.every((d) => d.text.toLowerCase().includes('scorecards removed most bias')));
  assert.ok(!c.some((d) => /great post/i.test(d.text)));
});
test('cadence plan: count, weekdays, pillar rotation', () => {
  const plan = core.cadencePlan({ pillars: ['hiring', 'engineering'], weeks: 4, postsPerWeek: 3, startDate: '2027-01-04' });
  assert.strictEqual(plan.length, 12);
  assert.strictEqual(plan[0].date, '2027-01-04'); // a Monday
  assert.strictEqual(plan[0].weekday, 'Monday');
  assert.strictEqual(plan[1].pillar, 'engineering');
  assert.ok(plan.every((p) => !['Saturday', 'Sunday'].includes(p.weekday)));
});
test('cadence exports markdown and ics', () => {
  const plan = core.cadencePlan({ pillars: ['hiring'], weeks: 1, postsPerWeek: 2, startDate: '2027-01-04' });
  assert.match(core.planToMarkdown(plan), /\| 2027-01-04 \| Monday \| hiring \|/);
  const ics = core.planToIcs(plan);
  assert.match(ics, /BEGIN:VCALENDAR/);
  assert.strictEqual((ics.match(/BEGIN:VEVENT/g) || []).length, 2);
});
test('cadence rejects empty pillars and bad dates', () => {
  assert.throws(() => core.cadencePlan({ pillars: [] }), /pillar/);
  assert.throws(() => core.cadencePlan({ pillars: ['x'], startDate: 'nope' }), /YYYY-MM-DD/);
});
test('profile audit scores a complete profile high, empty low', () => {
  const full = core.profileAudit({ headline: 'Backend developer | Node · Postgres', about: 'I help startups ship reliable APIs. '.repeat(4) + 'Cut p95 latency 40% in 2026.', hasPhoto: true, experience: 3, skills: 8 });
  const empty = core.profileAudit({});
  assert.ok(full.score >= 80 && empty.score <= 30);
  assert.strictEqual(full.total, 9);
});
test('weak opener and long hook produce suggestions', () => {
  const r = core.analyseDraft('Hey everyone, ' + 'word '.repeat(60));
  assert.ok(r.suggestions.some((s) => s.includes('weak opener')));
});
