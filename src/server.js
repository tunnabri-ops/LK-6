'use strict';
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const core = require('./core');

const ROUTES = {
  '/api/analyse': (b) => core.analyseDraft(b.text || '', b.kind || 'post'),
  '/api/clean': (b) => core.cleanDraft(b.text || ''),
  '/api/variants': (b) => core.variantsFromNotes(b),
  '/api/headlines': (b) => core.headlineOptions(b),
  '/api/comments': (b) => core.commentDrafts(b),
  '/api/plan': (b) => { const plan = core.cadencePlan(b); return { plan, markdown: core.planToMarkdown(plan), ics: core.planToIcs(plan) }; },
  '/api/profile': (b) => core.profileAudit(b),
};
function createServer() {
  return http.createServer((req, res) => {
    const send = (code, type, body) => { res.writeHead(code, { 'Content-Type': type }); res.end(body); };
    if (req.method === 'GET' && (req.url === '/' || req.url === '/index.html')) {
      return send(200, 'text/html; charset=utf-8',
        fs.readFileSync(path.join(__dirname, '..', 'public', 'index.html')));
    }
    if (req.method === 'POST' && ROUTES[req.url]) {
      let data = '';
      req.on('data', (c) => { data += c; if (data.length > 200000) req.destroy(); });
      req.on('end', () => {
        try { send(200, 'application/json', JSON.stringify(ROUTES[req.url](JSON.parse(data || '{}')))); }
        catch (e) { send(400, 'application/json', JSON.stringify({ error: e.message })); }
      });
      return;
    }
    send(404, 'text/plain', 'not found');
  });
}
if (require.main === module) {
  const port = Number(process.env.PORT || 4176);
  createServer().listen(port, '127.0.0.1', () => console.log(`LK-6 studio: http://127.0.0.1:${port}`));
}
module.exports = { createServer };
