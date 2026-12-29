'use strict';
/* Minimal MCP stdio server (JSON-RPC 2.0, newline-delimited). */
const core = require('./core');
const TOOLS = [
  { name: 'analyse_draft', description: 'Score a professional post/comment draft 0-100 with breakdown and fixes.',
    inputSchema: { type: 'object', properties: { text: { type: 'string' }, kind: { type: 'string', enum: ['post', 'headline', 'comment', 'about'] } }, required: ['text'] },
    run: (a) => core.analyseDraft(a.text, a.kind || 'post') },
  { name: 'clean_draft', description: 'Replace stock phrases, tidy spacing, cap hashtags; reports every change.',
    inputSchema: { type: 'object', properties: { text: { type: 'string' } }, required: ['text'] },
    run: (a) => core.cleanDraft(a.text) },
  { name: 'variants_from_notes', description: 'Three post drafts (lesson/story/question) built only from points you supply.',
    inputSchema: { type: 'object', properties: { topic: { type: 'string' }, points: { type: 'array', items: { type: 'string' } }, audience: { type: 'string' }, result: { type: 'string' } }, required: ['topic', 'points'] },
    run: (a) => core.variantsFromNotes(a) },
  { name: 'headline_options', description: 'Scored profile headline options from role, skills, outcome, audience.',
    inputSchema: { type: 'object', properties: { role: { type: 'string' }, skills: { type: 'array', items: { type: 'string' } }, outcome: { type: 'string' }, audience: { type: 'string' } }, required: ['role'] },
    run: (a) => core.headlineOptions(a) },
  { name: 'cadence_plan', description: 'Publishing calendar from content pillars, as rows plus Markdown and ICS.',
    inputSchema: { type: 'object', properties: { pillars: { type: 'array', items: { type: 'string' } }, weeks: { type: 'number' }, postsPerWeek: { type: 'number' }, startDate: { type: 'string' } }, required: ['pillars'] },
    run: (a) => { const plan = core.cadencePlan(a); return { plan, markdown: core.planToMarkdown(plan), ics: core.planToIcs(plan) }; } },
];
function handle(msg) {
  const reply = (result) => ({ jsonrpc: '2.0', id: msg.id, result });
  if (msg.method === 'initialize') return reply({ protocolVersion: '2024-11-05', capabilities: { tools: {} }, serverInfo: { name: 'lk-6', version: '1.0.0' } });
  if (msg.method === 'tools/list') return reply({ tools: TOOLS.map(({ name, description, inputSchema }) => ({ name, description, inputSchema })) });
  if (msg.method === 'tools/call') {
    const tool = TOOLS.find((t) => t.name === msg.params.name);
    if (!tool) return { jsonrpc: '2.0', id: msg.id, error: { code: -32602, message: `unknown tool ${msg.params.name}` } };
    try {
      const out = tool.run(msg.params.arguments || {});
      return reply({ content: [{ type: 'text', text: JSON.stringify(out, null, 2) }] });
    } catch (e) { return reply({ content: [{ type: 'text', text: e.message }], isError: true }); }
  }
  if (msg.id === undefined) return null;
  return { jsonrpc: '2.0', id: msg.id, error: { code: -32601, message: `unknown method ${msg.method}` } };
}
if (require.main === module) {
  let buf = '';
  process.stdin.setEncoding('utf8');
  process.stdin.on('data', (chunk) => {
    buf += chunk;
    let i;
    while ((i = buf.indexOf('\n')) !== -1) {
      const line = buf.slice(0, i).trim(); buf = buf.slice(i + 1);
      if (!line) continue;
      try { const r = handle(JSON.parse(line)); if (r) process.stdout.write(JSON.stringify(r) + '\n'); }
      catch { /* ignore malformed line */ }
    }
  });
}
module.exports = { handle, TOOLS };
