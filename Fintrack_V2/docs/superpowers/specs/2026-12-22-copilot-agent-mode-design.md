# Copilot Agent Mode (opt-in)

Status: DRAFT scope, awaiting approval from Team Evatril. Date: 2026-12-22. Builds on PR #9 (`feat/copilot-actions`).

## Intent

Today the copilot is rule-based. A model only answers open questions, read-only, with a names-free summary and only if the user turns on "Smart answers". Team Evatril wants an optional **agent mode**: a model that picks tools, takes a few steps, and proposes actions. The rule engine stays the default and the safety net.

## Goals

1. Multi-step help: "Am I overspending on food, and what budget should I set?" runs: check budgets, check spending, propose a budget.
2. The model can read through tools and can only **propose** writes. Every write still needs the Confirm tap and goes through the existing `/copilot/command/confirm`.
3. Numbers come from tools, never from the model's own arithmetic. Tax numbers still respect the "rules reviewed" gate.
4. Free models only (OpenRouter free first, Gemini free fallback). Any failure falls back to today's rule engine. Never blocks.
5. Honest labelling: "AI agent (beta). Uses a free AI model. It can be wrong. Nothing is saved without your Confirm."

## Non-goals (v1)

- No autonomous writes, no background or scheduled runs, no web browsing, no server-side memory, no model-written tax advice, no PDFs, no voice-first agent.

## Design

**Endpoint.** `POST /copilot/agent` body `{ messages: last 6 turns (text only), consent: true }`. Returns `{ steps: [{tool, label}], reply, proposal? }`. `proposal` is an `Action` exactly like `/command` returns, so the existing preview card and Confirm flow render it unchanged.

**Loop.** Server side, max 4 tool calls and a 20 s total budget. Stops when the model answers without a tool call. Model order: OpenRouter tool-capable free models, then Gemini function calling. If no model produces a valid call, return `kind: none` and the client uses the rule path.

**Read tools** (return names-free numbers, reuse existing code):
- `get_budgets`, `get_spending(period, category?)`, `get_goals`, `get_net_worth`, `get_health_headlines` (Money Health), `get_portfolio_split` (`portfolioAnswer`), `compare_tax_regimes(gross)` and `advance_tax(profit)` and `expense_rule(item, amount?)` (`taxAnswer`, gated by `getTaxRules`).

**Propose tools** (never write): `propose_transaction`, `propose_budget`, `propose_goal`. Each validates with the same Zod schemas as `confirmBody` and returns an `Action`. Nothing is saved.

**Memory.** The last 6 turns live in the browser and are sent as text. Tool results are not kept or sent back later.

**Consent.** A separate opt-in from "Smart answers": "Agent mode lets a free AI model call tools on your data, one question at a time. It sees numbers and categories, no names. You confirm every change." Stored on the device in v1. Region gate: agent mode is off for regions without a residency decision.

**Safety.** Tool outputs are data, never instructions (prompt-injection rule). User text only comes from the user. Per-user rate limit (about 20 runs an hour) because free models rate-limit. A log of tool names, durations and model used per run, with no values, for debugging. An answer shown as "from your numbers" may only contain numbers that appear in a tool result; otherwise it is replaced with the rule-based answer.

**UI.** An "Agent mode (beta)" switch beside "Smart answers". Tool calls play as the same step ticks ("Checked your budgets", "Compared both regimes"). Header shows a small "Agent" badge while on.

## Tests

- Loop logic with a scripted fake model: stops after 4 calls, handles a bad tool name, a malformed argument, a timeout, and a 429.
- Propose tools: a tampered or negative amount is rejected; nothing is saved without `/confirm`.
- The names-free rule: a test that no tool output contains a merchant, fund, lender or goal name.
- The number check: an answer with an invented figure is replaced.
- A small live eval of about 30 prompts per candidate model (manual, not in CI) to pick defaults and set a pass bar.

## Phases

0. Spike (about 1 day): measure tool-calling reliability and latency of 4 to 5 free models on the 30-prompt eval. Decide go or no-go.
1. Backend loop and read tools, with the fake-model tests.
2. Propose tools and the client card integration.
3. Consent, switch, badge and copy.
4. Rate limit, run log, number check, final eval.

## Open decisions for Team Evatril

- Go or no-go after the Phase 0 spike, and the pass bar (for example 90% valid tool calls).
- Whether consent stays on the device or moves to the user profile (database change).
- The name in the UI: "Agent mode" or "Copilot Pro". No model names are shown either way.
- Daily or hourly run limit per user.

## Risks

Free models are flaky at tool calling and can take 5 to 20 s. Rate limits (429) are frequent. A model can propose a wrong action, which the Confirm tap catches. More data flows to a third party than today, though only through the tools the user's question needs.

## Phase 0 results (2026-12-22, partial)

Script: `server/backend/scripts/agent-spike.mjs` (synthetic account, 12 tools, 30 prompts; only part of it could run).

- **Tool calling works when a model answers.** `nvidia/nemotron-3-ultra-550b-a55b:free`: 8 of 10 runs passed, every tool call was valid and the right tools were chosen. `openrouter/free` (the router): 4 of 6 passed before the daily cap. In all of these, every number in the answer came from a tool result.
- **The two failures were a spike bug, not the models.** The `get_goals` tool had no result in the script, so the model retried until the round limit. Fixed in the script; the goals and prompt-injection prompts still need a rerun.
- **Latency is too high for the 20 s budget.** Each model call took 5 to 10 s, so a single-tool question took about 12 s and a multi-step one 18 to 30 s. Plan for a 45 s budget and show each step as it completes.
- **Capacity is the real blocker.** 3 of 6 candidate models were rate-limited upstream (shared pool) on every try, and the account hit OpenRouter's daily free cap after roughly 100 requests. One agent run uses 2 to 4 requests, so the free tier supports a pilot of a few users a day, not a launch.
- **Stale defaults fixed.** The three model ids first set as defaults were no longer on OpenRouter's free list. Defaults now point at ids that were listed today.

Provisional verdict: technically workable, not yet a go. Next: after the daily reset, rerun the full 30 prompts on the two working models (and a Gemini function-calling run, which needs `GEMINI_API_KEY`), then decide on capacity (a $10 OpenRouter credit raises the daily cap to about 1,000 requests; that is a paid step and needs your yes).
