# LK-6

Write professional posts in your own voice — scored, cleaned and structured
locally, with no AI model, no account, and no invented facts.

Most "write my LinkedIn post" tools generate generic text that sounds like
everyone else. LK-6 takes the opposite approach: you supply the real points
from your own experience, and it helps you say them clearly. It scores a
draft, strips stock phrases ("leverage", "synergy", "in today's fast-paced
world"), builds three structured variants from your notes, drafts comments
that carry your actual point, scores profile headlines, audits a profile,
and plans a publishing cadence you can export to your calendar.

Everything runs offline on your machine. Nothing you type is sent anywhere.

## Quick start

Requires Node.js 18+. No dependencies to install.

```bash
git clone https://github.com/tunnabri-ops/LK-6.git
cd LK-6
node bin/lk-6.js demo
node bin/lk-6.js serve          # studio at http://127.0.0.1:4176
```

## Commands

```bash
# Score a draft 0-100 (hook, clarity, structure, voice, length) with fixes
node bin/lk-6.js analyse --file draft.txt
node bin/lk-6.js analyse --text "..." --kind comment

# Replace stock phrases, tidy spacing, cap hashtags at 5 (every change listed)
node bin/lk-6.js clean --file draft.txt

# Three drafts (lesson / story / question) from your own points
node bin/lk-6.js variants --topic "remote hiring" \
  --points "work samples beat CV keywords|decisions within 24 hours" \
  --audience founders

# Scored headline options (220-character limit respected)
node bin/lk-6.js headlines --role "Backend developer" \
  --skills "Node,Postgres" --outcome "ship reliable APIs" --audience startups

# Comment drafts that carry your point — never generic praise
node bin/lk-6.js comments --point "scorecards removed most bias in our loop" \
  --question "how do you calibrate"

# Publishing cadence as a Markdown table or an .ics calendar
node bin/lk-6.js plan --pillars "hiring,engineering,product" \
  --weeks 4 --per-week 3 --format ics > cadence.ics

# Profile audit: headline, about, photo, experience, skills
node bin/lk-6.js profile --headline "Backend developer | Node · Postgres" \
  --about "..." --photo --experience 3 --skills-count 8
```

## What the score checks

| Part | What it measures |
|---|---|
| Hook (20) | First line length, a number or question, no weak opener |
| Clarity (20) | Flesch reading ease, sentences over 28 words |
| Structure (20) | Paragraph breaks, lists, paragraphs over 60 words |
| Voice (20) | Stock phrases, excess exclamation marks and emoji |
| Length (20) | Fit against the real limit (post 3,000 / comment 1,250 / headline 220 / about 2,600 characters) |

Every deduction comes with a plain-language suggestion.

## For AI agents

- **MCP server:** `node bin/lk-6.js mcp` — stdio JSON-RPC with five tools
  (`analyse_draft`, `clean_draft`, `variants_from_notes`,
  `headline_options`, `cadence_plan`).
- **Skill file:** `SKILL.md` describes when and how an agent should use LK-6.

## Honest limits

- LK-6 does not write your opinions for you. Generators refuse to run with
  fewer than two real points, and they never add facts, numbers or stories
  you did not supply.
- The score is a transparent heuristic, not a prediction of reach. A high
  score means "clear and human-sounding", not "will go viral".
- Readability uses an English syllable heuristic; other languages score
  approximately.
- It does not post, comment, like or scrape anything. You paste the final
  text yourself — that is deliberate.
- Character limits follow LinkedIn's published limits at the time of
  writing and may change.

## Tests

```bash
npm test    # 24 tests, node:test, no dependencies
```

## Licence

MIT. Inspired by [sergebulaev/linkedin-skills](https://github.com/sergebulaev/linkedin-skills);
all code here is original.
