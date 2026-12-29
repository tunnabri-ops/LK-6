'use strict';
/* LK-6 core: authentic professional-writing tools. No network, no model,
   no invented facts — every generator only rearranges words you supply. */

const CLICHES = [
  ["in today's fast-paced world", ''], ["in today's digital age", ''],
  ['delve into', 'look at'], ['delve', 'look'], ['leverage', 'use'],
  ['utilize', 'use'], ['game-changer', 'big change'], ['game changer', 'big change'],
  ['unlock the power of', 'use'], ['unlock', 'open up'], ['elevate', 'improve'],
  ['supercharge', 'speed up'], ['revolutionize', 'change'], ['cutting-edge', 'new'],
  ['state-of-the-art', 'modern'], ['synergy', 'teamwork'], ['paradigm shift', 'big change'],
  ['thought leader', 'practitioner'], ['guru', 'specialist'], ['ninja', 'specialist'],
  ['rockstar', 'strong performer'], ['humbled and honored', 'glad'],
  ['thrilled to announce', 'sharing'], ['excited to announce', 'sharing'],
  ["i'm excited to share", 'sharing'], ['at the end of the day', 'in the end'],
  ['needless to say', ''], ['it goes without saying', ''],
  ['in conclusion', 'so'], ['furthermore', 'also'], ['moreover', 'also'],
  ['additionally', 'also'], ['in order to', 'to'], ['due to the fact that', 'because'],
  ['a wide range of', 'many'], ['plays a crucial role', 'matters'],
  ['crucial', 'important'], ['pivotal', 'important'], ['robust', 'solid'],
  ['seamless', 'smooth'], ['holistic', 'complete'], ['ecosystem', 'system'],
  ['journey', 'work'], ['landscape', 'field'], ['realm', 'area'],
  ['tapestry', 'mix'], ['testament to', 'proof of'], ['ever-evolving', 'changing'],
];
const WEAK_OPENERS = ['i think', 'i believe', 'just wanted to', 'so,', 'well,', 'hey everyone', 'hello everyone', 'dear connections'];
const FORMATS = ['lesson', 'story', 'list', 'question', 'before-after', 'mistake'];
const LIMITS = { post: 3000, headline: 220, comment: 1250, about: 2600 };

const words = (t) => (String(t || '').match(/[\p{L}\p{N}][\p{L}\p{N}'-]*/gu) || []);
const sentences = (t) => String(t || '').split(/[.!?]+/).map((s) => s.trim()).filter(Boolean);
const paragraphs = (t) => String(t || '').split(/\n\s*\n/).map((s) => s.trim()).filter(Boolean);
const lines = (t) => String(t || '').split(/\n/).map((s) => s.trim()).filter(Boolean);
const clamp = (n, lo, hi) => Math.max(lo, Math.min(hi, n));
const escRe = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

function syllables(word) {
  const w = word.toLowerCase().replace(/[^a-z]/g, '');
  if (!w) return 1;
  const groups = w.replace(/e$/, '').match(/[aeiouy]+/g);
  return Math.max(1, groups ? groups.length : 1);
}
function readability(text) {
  const ws = words(text), ss = sentences(text);
  if (!ws.length || !ss.length) return { flesch: 0, grade: 0, label: 'empty' };
  const syl = ws.reduce((a, w) => a + syllables(w), 0);
  const flesch = 206.835 - 1.015 * (ws.length / ss.length) - 84.6 * (syl / ws.length);
  const grade = 0.39 * (ws.length / ss.length) + 11.8 * (syl / ws.length) - 15.59;
  const label = flesch >= 70 ? 'easy' : flesch >= 50 ? 'fairly easy' : flesch >= 30 ? 'difficult' : 'very difficult';
  return { flesch: Math.round(clamp(flesch, 0, 100)), grade: Math.round(clamp(grade, 0, 20) * 10) / 10, label };
}
function findCliches(text) {
  const lower = String(text || '').toLowerCase(), hits = [];
  for (const [phrase, fix] of CLICHES) {
    let i = 0, count = 0;
    while ((i = lower.indexOf(phrase, i)) !== -1) { count++; i += phrase.length; }
    if (count) hits.push({ phrase, count, suggestion: fix || '(delete)' });
  }
  return hits.sort((a, b) => b.count - a.count);
}
function hashtags(text) { return String(text || '').match(/#[\p{L}\p{N}_]+/gu) || []; }

function analyseDraft(text, kind = 'post') {
  text = String(text || '');
  const limit = LIMITS[kind] || LIMITS.post;
  const ws = words(text), ss = sentences(text), ps = paragraphs(text), ls = lines(text);
  const hook = ls[0] || '';
  const tags = hashtags(text);
  const links = (text.match(/https?:\/\/\S+/g) || []).length;
  const emoji = (text.match(/\p{Extended_Pictographic}/gu) || []).length;
  const cliches = findCliches(text);
  const clicheCount = cliches.reduce((a, c) => a + c.count, 0);
  const read = readability(text);
  const longSentences = ss.filter((s) => words(s).length > 28).length;
  const longParas = ps.filter((p) => words(p).length > 60).length;
  const hasQuestion = /\?/.test(text);
  const hasNumber = /\d/.test(hook) || /\d/.test(text);
  const weakOpener = WEAK_OPENERS.find((o) => hook.toLowerCase().startsWith(o)) || null;
  const exclamations = (text.match(/!/g) || []).length;

  const parts = {
    hook: 0, clarity: 0, structure: 0, voice: 0, length: 0,
  };
  if (hook) {
    parts.hook += hook.length <= 90 ? 12 : hook.length <= 140 ? 8 : 3;
    if (/\?|\d/.test(hook)) parts.hook += 4;
    if (!weakOpener) parts.hook += 4;
  }
  parts.clarity = clamp(Math.round(read.flesch / 5) - longSentences * 2, 0, 20);
  parts.structure = clamp((ps.length >= 3 ? 10 : ps.length * 3) + (ls.some((l) => /^[-•\d]/.test(l)) ? 5 : 0) - longParas * 3, 0, 20);
  parts.voice = clamp(20 - clicheCount * 4 - Math.max(0, exclamations - 1) * 2 - Math.max(0, emoji - 3) * 2, 0, 20);
  const ratio = text.length / limit;
  parts.length = text.length === 0 ? 0 : ratio > 1 ? 2 : ratio >= 0.08 && ratio <= 0.75 ? 20 : 12;
  const score = Object.values(parts).reduce((a, b) => a + b, 0);

  const suggestions = [];
  if (!text.trim()) suggestions.push('Write something first — there is nothing to score yet.');
  if (hook.length > 140) suggestions.push('Shorten the first line: it is the only part shown before "see more". Aim for under 90 characters.');
  if (weakOpener) suggestions.push(`Drop the weak opener "${weakOpener}" and start with the point itself.`);
  if (clicheCount) suggestions.push(`Replace ${clicheCount} stock phrase${clicheCount > 1 ? 's' : ''} (${cliches.slice(0, 3).map((c) => `"${c.phrase}"`).join(', ')}) with your own words.`);
  if (longSentences) suggestions.push(`${longSentences} sentence${longSentences > 1 ? 's run' : ' runs'} past 28 words — split them.`);
  if (longParas) suggestions.push(`${longParas} paragraph${longParas > 1 ? 's are' : ' is'} over 60 words — add line breaks; most readers are on a phone.`);
  if (tags.length > 5) suggestions.push(`${tags.length} hashtags is too many; 3-5 specific ones read better.`);
  if (tags.length === 0 && kind === 'post') suggestions.push('Add 3-5 specific hashtags so the right people can find this.');
  if (!hasQuestion && kind === 'post') suggestions.push('End with one genuine question to invite replies, not a generic "thoughts?".');
  if (!hasNumber) suggestions.push('A concrete number (time, count, result) makes a claim believable.');
  if (text.length > limit) suggestions.push(`Over the ${limit}-character ${kind} limit by ${text.length - limit} characters.`);
  if (emoji > 3) suggestions.push(`${emoji} emoji is a lot for a professional post; keep 0-3.`);
  if (links > 1) suggestions.push('More than one link splits attention; keep the single most useful one.');

  return {
    kind, score, breakdown: parts, suggestions,
    stats: {
      characters: text.length, limit, words: ws.length, sentences: ss.length,
      paragraphs: ps.length, lines: ls.length, hook, hookCharacters: hook.length,
      hashtags: tags, links, emoji, exclamations, longSentences, longParagraphs: longParas,
      readingSeconds: Math.round(ws.length / 200 * 60),
    },
    readability: read, cliches,
  };
}

function cleanDraft(text, { maxHashtags = 5 } = {}) {
  let out = String(text || '');
  const changes = [];
  for (const [phrase, fix] of [...CLICHES].sort((a, b) => b[0].length - a[0].length)) {
    const re = new RegExp(escRe(phrase), 'gi');
    if (re.test(out)) {
      out = out.replace(re, (m) => {
        if (!fix) return '';
        return m[0] === m[0].toUpperCase() ? fix[0].toUpperCase() + fix.slice(1) : fix;
      });
      changes.push(`"${phrase}" -> ${fix ? `"${fix}"` : '(deleted)'}`);
    }
  }
  const before = out;
  out = out.replace(/[ \t]+/g, ' ').replace(/ +([,.!?;:])/g, '$1')
    .replace(/\n{3,}/g, '\n\n').split('\n').map((l) => l.trim()).join('\n').trim();
  // Cap hashtags, keep the first maxHashtags, drop duplicates.
  const seen = new Set(); let kept = 0;
  out = out.replace(/#[\p{L}\p{N}_]+/gu, (tag) => {
    const key = tag.toLowerCase();
    if (seen.has(key) || kept >= maxHashtags) { changes.push(`removed hashtag ${tag}`); return ''; }
    seen.add(key); kept++; return tag;
  }).replace(/[ \t]+\n/g, '\n').replace(/\n{3,}/g, '\n\n').trim();
  if (out !== before && !changes.length) changes.push('tidied spacing and blank lines');
  // Sentence-initial capitalisation after deletions.
  out = out.replace(/^[\s,;:]+/, '').replace(/(^|[.!?]\s+|\n)([a-z])/g, (m, pre, ch) => pre + ch.toUpperCase());
  return { text: out, changes, before: analyseDraft(text).score, after: analyseDraft(out).score };
}

function need(value, name) {
  if (!value || !String(value).trim()) throw new Error(`${name} is required — LK-6 only rearranges words you supply, it does not invent facts.`);
  return String(value).trim();
}
function needPoints(points) {
  const list = (Array.isArray(points) ? points : String(points || '').split(/\n|;/))
    .map((p) => String(p).trim()).filter(Boolean);
  if (list.length < 2) throw new Error('Give at least 2 points from your own experience; LK-6 will not invent them.');
  return list;
}
const cap = (s) => { s = String(s).trim(); return s ? s[0].toUpperCase() + s.slice(1) : s; };
const fullStop = (s) => /[.!?]$/.test(s.trim()) ? s.trim() : s.trim() + '.';

function variantsFromNotes({ topic, points, audience = '', result = '' } = {}) {
  topic = need(topic, 'topic');
  const pts = needPoints(points);
  const who = audience ? ` for ${audience}` : '';
  const list = pts.map((p, i) => `${i + 1}. ${fullStop(cap(p))}`).join('\n');
  const bullets = pts.map((p) => `- ${fullStop(cap(p))}`).join('\n');
  const resultLine = result ? `\n\n${fullStop(cap(result))}` : '';
  const drafts = [
    {
      format: 'lesson',
      text: `${cap(topic)} taught me ${pts.length} things${who}.\n\n${list}${resultLine}\n\nWhich of these matches your experience?`,
    },
    {
      format: 'story',
      text: `I got ${topic} wrong before I got it right.\n\nWhat actually worked:\n${bullets}${resultLine}\n\nWhat would you add?`,
    },
    {
      format: 'question',
      text: `What is the hardest part of ${topic}${who}?\n\nFrom my side:\n${bullets}${resultLine}\n\nHow do you handle it?`,
    },
  ];
  return drafts.map((d) => ({ ...d, analysis: analyseDraft(d.text) }));
}

function headlineOptions({ role, skills = [], outcome = '', audience = '' } = {}) {
  role = need(role, 'role');
  const sk = (Array.isArray(skills) ? skills : String(skills).split(',')).map((s) => String(s).trim()).filter(Boolean);
  const opts = [];
  if (sk.length) opts.push(`${cap(role)} | ${sk.join(' · ')}`);
  if (outcome && audience) opts.push(`${cap(role)} helping ${audience} ${outcome}`);
  if (outcome) opts.push(`${cap(role)} — ${outcome}`);
  if (sk.length && outcome) opts.push(`${sk[0]} ${role.toLowerCase()} | ${outcome}`);
  opts.push(cap(role) + (audience ? ` for ${audience}` : ''));
  const seen = new Set();
  return opts.filter((o) => o.length <= LIMITS.headline && !seen.has(o) && seen.add(o))
    .map((text) => ({
      text, characters: text.length,
      score: clamp(50 + (text.includes('|') || text.includes('—') ? 15 : 0)
        + (sk.some((s) => text.toLowerCase().includes(s.toLowerCase())) ? 20 : 0)
        + (outcome && text.toLowerCase().includes(outcome.toLowerCase().slice(0, 12)) ? 15 : 0)
        - findCliches(text).length * 10, 0, 100),
    })).sort((a, b) => b.score - a.score);
}

function commentDrafts({ point, question = '', experience = '' } = {}) {
  point = need(point, 'point');
  const drafts = [
    `This matches what I have seen: ${fullStop(point)}${question ? ` ${fullStop(cap(question)).replace(/\.$/, '?')}` : ''}`,
    `${cap(fullStop(point))}${experience ? ` In my case, ${fullStop(experience)}` : ''}`,
    `One thing I would add: ${fullStop(point)}${question ? ` ${cap(question).replace(/\.*$/, '?')}` : ' Curious how others see it.'}`,
  ];
  return drafts.map((text) => ({ text, characters: text.length, analysis: analyseDraft(text, 'comment') }));
}

function cadencePlan({ pillars, weeks = 4, postsPerWeek = 3, startDate } = {}) {
  const list = (Array.isArray(pillars) ? pillars : String(pillars || '').split(/,|\n/))
    .map((p) => String(p).trim()).filter(Boolean);
  if (!list.length) throw new Error('Give at least one content pillar (a topic you can actually write about).');
  weeks = clamp(Math.round(weeks) || 4, 1, 12);
  postsPerWeek = clamp(Math.round(postsPerWeek) || 3, 1, 7);
  const start = startDate ? new Date(startDate + 'T00:00:00Z') : new Date();
  if (Number.isNaN(start.getTime())) throw new Error('startDate must be YYYY-MM-DD.');
  // Weekday slots spread across the week.
  const slotDays = { 1: [1], 2: [1, 4], 3: [1, 3, 5], 4: [1, 2, 4, 5], 5: [1, 2, 3, 4, 5], 6: [1, 2, 3, 4, 5, 6], 7: [0, 1, 2, 3, 4, 5, 6] }[postsPerWeek];
  const plan = [];
  const cursor = new Date(Date.UTC(start.getUTCFullYear(), start.getUTCMonth(), start.getUTCDate()));
  let n = 0;
  while (plan.length < weeks * postsPerWeek) {
    if (slotDays.includes(cursor.getUTCDay()) && cursor >= new Date(Date.UTC(start.getUTCFullYear(), start.getUTCMonth(), start.getUTCDate()))) {
      plan.push({
        date: cursor.toISOString().slice(0, 10),
        weekday: ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'][cursor.getUTCDay()],
        pillar: list[n % list.length],
        format: FORMATS[n % FORMATS.length],
        prompt: `Write a ${FORMATS[n % FORMATS.length]} post about ${list[n % list.length]} from one real example.`,
      });
      n++;
    }
    cursor.setUTCDate(cursor.getUTCDate() + 1);
    if (n > 500) break;
  }
  return plan;
}
function planToMarkdown(plan) {
  return ['| Date | Day | Pillar | Format | Prompt |', '|---|---|---|---|---|',
    ...plan.map((p) => `| ${p.date} | ${p.weekday} | ${p.pillar} | ${p.format} | ${p.prompt} |`)].join('\n');
}
function planToIcs(plan, hourUtc = 3) {
  const stamp = (d) => d.replace(/-/g, '') + 'T' + String(hourUtc).padStart(2, '0') + '0000Z';
  const events = plan.map((p, i) => ['BEGIN:VEVENT', `UID:lk6-${p.date}-${i}@lk-6`,
    `DTSTART:${stamp(p.date)}`, `SUMMARY:Post: ${p.pillar} (${p.format})`,
    `DESCRIPTION:${p.prompt}`, 'END:VEVENT'].join('\r\n'));
  return ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//LK-6//cadence//EN', ...events, 'END:VCALENDAR'].join('\r\n');
}

function profileAudit({ headline = '', about = '', hasPhoto = false, experience = 0, skills = 0 } = {}) {
  const checks = [];
  const add = (name, ok, tip) => checks.push({ name, ok: Boolean(ok), tip });
  add('Headline says more than a job title', headline.includes('|') || headline.includes('—') || words(headline).length >= 6,
    'Use "Role | skill · skill" or "Role helping <who> <outcome>".');
  add('Headline within 220 characters', headline.length > 0 && headline.length <= LIMITS.headline, 'Keep it under 220 characters.');
  add('No stock phrases in headline', findCliches(headline).length === 0, 'Drop words like guru, ninja, thought leader.');
  add('About section written', words(about).length >= 40, 'Write at least 40 words: who you help, proof, how to reach you.');
  add('About has a concrete number', /\d/.test(about), 'One real number beats three adjectives.');
  add('About within 2,600 characters', about.length <= LIMITS.about, 'Trim the About section to 2,600 characters.');
  add('Profile photo set', hasPhoto, 'Profiles with a photo get far more views.');
  add('Experience entries present', Number(experience) >= 1, 'Add at least your current role with outcomes, not duties.');
  add('Skills listed', Number(skills) >= 5, 'List at least 5 skills people would search for.');
  const passed = checks.filter((c) => c.ok).length;
  return { score: Math.round(passed / checks.length * 100), passed, total: checks.length, checks };
}

module.exports = {
  analyseDraft, cleanDraft, variantsFromNotes, headlineOptions, commentDrafts,
  cadencePlan, planToMarkdown, planToIcs, profileAudit, readability, findCliches,
  LIMITS, FORMATS,
};
