# LK-6 skill

Use LK-6 when a user wants help writing a professional (LinkedIn-style) post,
comment, headline or content plan — and wants it to sound like them, not like
a template.

Rules for agents:
- Always ask for the user's real points first. LK-6 refuses to invent facts;
  do not work around that by making points up yourself.
- Run `analyse_draft` before suggesting edits, and quote the score breakdown.
- Run `clean_draft` to remove stock phrases; show the change list.
- Never post, comment or scrape on the user's behalf with this tool. The user
  pastes the final text themselves.

Commands: `node bin/lk-6.js analyse|clean|variants|headlines|comments|plan|profile|serve|mcp|demo`.
MCP: `node bin/lk-6.js mcp` (tools: analyse_draft, clean_draft,
variants_from_notes, headline_options, cadence_plan).
