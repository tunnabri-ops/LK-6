'use strict';
const { test, before, after } = require('node:test');
const assert = require('node:assert');
const { createServer } = require('../src/server');
const mcp = require('../src/mcp');

let server, base;
before(async () => {
  server = createServer();
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  base = `http://127.0.0.1:${server.address().port}`;
});
after(() => server.close());

test('studio page serves', async () => {
  const r = await fetch(base + '/');
  assert.strictEqual(r.status, 200);
  assert.match(await r.text(), /LK-6/);
});
test('analyse API returns a score', async () => {
  const r = await fetch(base + '/api/analyse', { method: 'POST', body: JSON.stringify({ text: 'We shipped in 6 days.\n\nHere is how.\n\nWhat would you cut?' }) });
  const j = await r.json();
  assert.ok(j.score > 0 && j.stats.words > 5);
});
test('variants API rejects invented content', async () => {
  const r = await fetch(base + '/api/variants', { method: 'POST', body: JSON.stringify({ topic: 'x', points: ['one'] }) });
  assert.strictEqual(r.status, 400);
});
test('unknown route 404s', async () => {
  assert.strictEqual((await fetch(base + '/nope')).status, 404);
});
test('mcp lists five tools and calls one', () => {
  const list = mcp.handle({ jsonrpc: '2.0', id: 1, method: 'tools/list' });
  assert.strictEqual(list.result.tools.length, 5);
  const call = mcp.handle({ jsonrpc: '2.0', id: 2, method: 'tools/call', params: { name: 'clean_draft', arguments: { text: 'We leverage synergy.' } } });
  assert.match(call.result.content[0].text, /teamwork/);
});
test('mcp unknown tool errors cleanly', () => {
  assert.ok(mcp.handle({ jsonrpc: '2.0', id: 3, method: 'tools/call', params: { name: 'nope', arguments: {} } }).error);
});
