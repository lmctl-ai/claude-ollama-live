# Agent guide: claude-ollama-live

Small repo, no durable-memory directory needed.

- Purpose: one Claude Code probe (`scripts/probe.mjs`) run in Actions against Ollama Cloud (live, needs the `OLLAMA_API_KEY` secret, only via the private runner) and a mock lane (`scripts/mock.mjs`) using the latest `lmctl-ai/lmmock` release binary with its built-in `llm-api` handler.
- Test: `npm test` (offline oracle). Mock lane locally: set `LMMOCK_BIN`, `CLAUDE_BIN`, `PROBE_MODEL`, then `node scripts/mock.mjs`.
- Workflow: `.github/workflows/probe.yml`; push runs mock only. Never print or commit secrets.
- Status: mock lane tracks the latest lmmock release (v0.1.117 uses `exec --builtin`, not `--script`). If lmmock's CLI changes again, fix `scripts/mock.mjs` and `scripts/setup-mock.mjs`.

## Relationships

```repo-map
repo: lmctl-ai/claude-ollama-live
tests: lmctl-ai/lmmock
dependents: lmctlhq/claude-ollama-live-runner
```
