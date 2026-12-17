# codecrate — verified facts for AI-written content

Use ONLY these facts about codecrate. Sources: the kit files and tests in /Users/htuan/Me/GitHub/codecrate-products (iMac)
and the public store pages, read 17/12/2026. Do not invent sales numbers, reviews, ratings, user counts, testimonials or
measured time savings. No kit has a measured end-to-end result; say what the files and tests do, nothing more.

## Seller
- codecrate is an independent seller of developer kits for AI-assisted coding. Not affiliated with or endorsed by Anthropic, OpenAI, Cursor or any company whose product is named.
- Every kit is a one-time purchase, delivered as a zip download. No subscription, no account needed to use the files.
- Stores: https://codecratekits.itch.io (all 12 kits) · https://codecrate.gumroad.com · Polar checkout links (9 developer kits).
- Scripts in the kits are Python standard library only (Python 3.9+), no network calls unless stated.

## Project Context Kit (US$19) — https://codecratekits.itch.io/project-context-kit
- Problem it targets: re-explaining the project to Claude Code at the start of every session, and losing the latest request, task list and edited files when a long session compacts; CLAUDE.md going stale.
- `ctx.py init` drafts CLAUDE.md and AGENTS.md from facts it reads in the repo: package.json scripts, Makefile targets, pyproject scripts, entry points, test files, CI files, variable names in .env.example. It never overwrites an existing file (writes CLAUDE.md.new). Lines it cannot know are marked TODO(ctx).
- With `--agents`, AGENTS.md holds the content and CLAUDE.md only imports it (`@AGENTS.md`), so the two cannot drift apart.
- `ctx.py check` reports: npm/pnpm/yarn/bun scripts and make targets named in the file that do not exist, backticked paths that do not exist, file over 200 lines (warning) or 400 (error), unfilled TODO(ctx) lines, CLAUDE.md and AGENTS.md both present without one importing the other, test/lint/build/typecheck scripts never mentioned. Exit code 1 on errors, usable in CI.
- The included sample repo has a stale CLAUDE.md with 3 planted errors (a renamed script, a missing Makefile target, a moved folder); `check` reports exactly those 3.
- 4 Claude Code hooks: SessionStart adds branch, ahead/behind, uncommitted files and last 5 commits; PreCompact saves the user's last 3 requests, the task list and edited files to .claude/context/snapshot.md and asks the compaction summary to keep them; SessionStart after compaction puts the snapshot back; SubagentStart gives subagents the Commands and Rules sections of CLAUDE.md/AGENTS.md; SubagentStop sends a subagent back once if it claims it saved a file that does not exist.
- Installer registers the hooks in .claude/settings.json, keeps the user's other hooks, backs up the old file, refuses invalid JSON, uninstalls cleanly.
- 16 automated tests, passing on Python 3.9 and 3.15. 22 files.
- Limits: hooks are for Claude Code only; the snapshot keeps requests, tasks and file names, not the reasoning; the false-save check reads English phrasing.

## Other kits (one line each; price; itch.io page)
- MCP Server Starter Kit (Python), $29 — template MCP server, 3 example servers (notes, read-only SQLite, CSV), a checker, 35 tests. https://codecratekits.itch.io/mcp-server-starter-kit
- Cursor Rules Pack, $15 — 30 project rules (.mdc), an installer that picks rules for the detected stack, a rules linter. https://codecratekits.itch.io/cursor-rules-pack
- Claude Code Skills Pack, $19 — 15 Agent Skills, 4 helper scripts (repo map, secret scanner with masked output, migration risk check, changelog), a skill checker, 13 tests. https://codecratekits.itch.io/claude-code-skills-pack
- LLM Cost and Token Budget Kit, $19 — cost reports by day/model/tag from Claude and OpenAI usage logs, budgets that exit 2 when over, estimates; Claude prices as of 2026-12-17, other providers added by the user; 22 tests. https://codecratekits.itch.io/llm-cost-budget-kit
- Command Pack for Claude Code, $12 — 24 slash commands and 8 subagents. https://codecratekits.itch.io/claude-code-command-pack
- Agent Guardrails Kit, $29 — hooks that block destructive commands, with undo. https://codecratekits.itch.io/agent-guardrails-kit
- Agent Handoff and Memory Kit, $19 — briefs, file-based project memory, resume notes, review loops. https://codecratekits.itch.io/agent-handoff-memory-kit
- Prompt Regression Kit, $29 — unit tests for LLM prompts, one Python file. https://codecratekits.itch.io/prompt-regression-kit
- AI Short Film Production Kit $29, AI Short Video Workflow Kit $29, AI Ad Creative Kit $39 — workflow templates (itch.io only among the developer stores).
