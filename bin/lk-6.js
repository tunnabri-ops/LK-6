#!/usr/bin/env node
'use strict';
const fs = require('node:fs');
const core = require('../src/core');

const [cmd, ...rest] = process.argv.slice(2);
const arg = (name, fallback = '') => {
  const i = rest.indexOf('--' + name);
  return i === -1 ? fallback : rest[i + 1] || fallback;
};
const textArg = () => arg('file') ? fs.readFileSync(arg('file'), 'utf8') : arg('text') || rest.filter((r) => !r.startsWith('--')).join(' ');
const print = (v) => console.log(typeof v === 'string' ? v : JSON.stringify(v, null, 2));

try {
  switch (cmd) {
    case 'analyse': {
      const r = core.analyseDraft(textArg(), arg('kind', 'post'));
      print(`Score ${r.score}/100  (hook ${r.breakdown.hook}, clarity ${r.breakdown.clarity}, structure ${r.breakdown.structure}, voice ${r.breakdown.voice}, length ${r.breakdown.length})`);
      print(`${r.stats.characters}/${r.stats.limit} chars, ${r.stats.words} words, ~${r.stats.readingSeconds}s read, readability ${r.readability.flesch} (${r.readability.label})`);
      r.suggestions.forEach((s) => print('- ' + s));
      break;
    }
    case 'clean': { const r = core.cleanDraft(textArg()); print(r.text); print(`\n[${r.changes.length} changes, score ${r.before} -> ${r.after}]`); r.changes.forEach((c) => print('- ' + c)); break; }
    case 'variants':
      core.variantsFromNotes({ topic: arg('topic'), points: arg('points').split('|'), audience: arg('audience'), result: arg('result') })
        .forEach((d) => print(`\n--- ${d.format} (score ${d.analysis.score}) ---\n${d.text}`));
      break;
    case 'headlines':
      core.headlineOptions({ role: arg('role'), skills: arg('skills').split(','), outcome: arg('outcome'), audience: arg('audience') })
        .forEach((h) => print(`${h.score}  ${h.text}  (${h.characters} chars)`));
      break;
    case 'comments':
      core.commentDrafts({ point: arg('point'), question: arg('question'), experience: arg('experience') })
        .forEach((d) => print(`- ${d.text}`));
      break;
    case 'plan': {
      const plan = core.cadencePlan({ pillars: arg('pillars').split(','), weeks: Number(arg('weeks', 4)), postsPerWeek: Number(arg('per-week', 3)), startDate: arg('start') || undefined });
      print(arg('format') === 'ics' ? core.planToIcs(plan) : core.planToMarkdown(plan));
      break;
    }
    case 'profile':
      print(core.profileAudit({ headline: arg('headline'), about: arg('about'), hasPhoto: rest.includes('--photo'), experience: Number(arg('experience', 0)), skills: Number(arg('skills-count', 0)) }));
      break;
    case 'serve': require('../src/server'); process.argv[1] = __filename; require('../src/server').createServer()
      .listen(Number(arg('port', 4176)), '127.0.0.1', () => console.log(`LK-6 studio: http://127.0.0.1:${arg('port', 4176)}`)); break;
    case 'mcp': require('../src/mcp'); break;
    case 'demo': {
      const sample = "In today's fast-paced world, I'm thrilled to announce we leverage cutting-edge synergy to supercharge our journey!!! #a #b #c #d #e #f #g";
      print('BEFORE: ' + sample);
      const r = core.cleanDraft(sample);
      print('AFTER:  ' + r.text);
      print(`Score ${r.before} -> ${r.after}; changes: ${r.changes.join('; ')}`);
      break;
    }
    default:
      print(`LK-6 — write professional posts in your own voice.

Usage:
  lk-6 analyse  --text "..." [--kind post|headline|comment|about]   (or --file draft.txt)
  lk-6 clean    --text "..."
  lk-6 variants --topic "remote hiring" --points "point one|point two" [--audience "founders"] [--result "..."]
  lk-6 headlines --role "Backend developer" --skills "Node,Postgres" --outcome "ship faster" --audience "startups"
  lk-6 comments --point "your real point" [--question "..."] [--experience "..."]
  lk-6 plan     --pillars "hiring,engineering" [--weeks 4] [--per-week 3] [--start 2027-01-04] [--format ics]
  lk-6 profile  --headline "..." --about "..." --photo --experience 3 --skills-count 8
  lk-6 serve [--port 4176] | mcp | demo`);
  }
} catch (e) { console.error('Error: ' + e.message); process.exit(1); }
