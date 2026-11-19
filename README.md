# Claude Code with Ollama Cloud, qualified in Actions

Documentation: [Quick reference](https://www.lmctl.com/tools/claude-ollama-live/) · [LLM skill](https://www.lmctl.com/tools/claude-ollama-live/skill.html) · [Guide](https://www.lmctl.com/tools/claude-ollama-live/guide.html) · [Reference](https://www.lmctl.com/tools/claude-ollama-live/reference.html)

This repository defines one shared CLI probe and a reusable workflow with live and mock jobs.
Claude Code is pinned to npm `@anthropic-ai/claude-code@2.1.316`, installed in a private prefix.
Every invocation gets a temporary HOME and CLAUDE_CONFIG_DIR; no session is persisted.
No global Claude installation or existing user configuration is used.

The prompt is exactly `Reply with exactly OLLAMA_CLAUDE_OK_107. Do not call any tools.`
The oracle requires exit 0, final JSON type=result/subtype=success/is_error=false, and exact nonempty text.
Live uses a synthetic invalid-key rejection as its failing control. Mock changes only its configured reply
and must reach the wrong-reply oracle with client exit 0. Empty output, setup errors and skipped jobs are not proof.
The mock audit must confirm a real POST /v1/messages with HTTP 200.

## Direct cloud configuration

```sh
# Set the token only through your secret manager/Actions environment; never save it in settings files.
ANTHROPIC_BASE_URL=https://ollama.com
ANTHROPIC_API_KEY=""
ANTHROPIC_MODEL=glm-5.3-flash
# ANTHROPIC_AUTH_TOKEN is supplied from the OLLAMA_API_KEY Actions secret.
```

Ollama's [Claude integration](https://docs.ollama.com/integrations/claude-code) documents this
bearer route without a local daemon. Leave `/v1` off the base URL; Messages is `/v1/messages`.
Hosted names such as `glm-5.3-flash` differ from the local signed-in proxy name
`glm-5.3-flash:cloud`. The [model card](https://ollama.com/library/glm-5.3-flash)
labels tools/thinking/cloud support. This small probe tests text transport, not tool execution.

`ANTHROPIC_MODEL` and all four `ANTHROPIC_DEFAULT_{OPUS,SONNET,HAIKU,FABLE}_MODEL`
slots are pinned to the same hosted ID to avoid incidental aliases routing elsewhere.
See [model configuration](https://code.claude.com/docs/en/model-config).
`DISABLE_PROMPT_CACHING=1` is set. Ollama's [compatibility contract](https://docs.ollama.com/api/anthropic-compatibility)
supports Messages, SSE and compatible function calls but marks prompt-cache controls, count_tokens,
forced tool_choice, metadata and several hosted features unsupported. Thinking budget_tokens is not enforced;
omitting a thinking request does not turn off a model that thinks by default.

The harness uses `--bare -p --output-format json --tools "" --setting-sources ""`,
explicit empty MCP config and `--no-session-persistence`. Standard input is closed: no TTY is needed.
No permission-bypass flag is needed because tools are disabled. Agentic use must pre-approve narrow tools
with `--allowedTools`; `--dangerously-skip-permissions` is appropriate only for an isolated disposable
runner. [CLI reference](https://code.claude.com/docs/en/cli-reference),
[headless/bare mode](https://code.claude.com/docs/en/headless),
[environment](https://code.claude.com/docs/en/env-vars) and
[settings precedence](https://code.claude.com/docs/en/settings) are the primary references.
Settings can override inherited values: start with fresh config rather than editing ~/.claude.
We impose no response/output cap, process deadline or sleeps; errors are reported without raw client output.

Anthropic compatibility arrived in [Ollama 0.14.0](https://github.com/ollama/ollama/releases/tag/v0.14.0).
[0.15.0](https://github.com/ollama/ollama/releases/tag/v0.15.0) added `ollama launch`.
For local setup, `ollama launch claude --model glm-5.3-flash:cloud --yes -- -p "..."`
skips selectors; it requires a signed-in local Ollama server. CI here uses direct cloud instead.

## Organization-secret boundary

The operator key is named `OLLAMA_API_KEY` in **lmctlhq**. GitHub organization secrets are scoped to that
organization's allowed repositories; they do not appear in a separate lmctl-ai organization.
The public push workflow therefore runs mock only, visibly skipping live. That is never claimed as live proof.
The private `lmctlhq/claude-ollama-live-runner` manually calls this public reusable workflow at an exact commit,
passing `secrets.OLLAMA_API_KEY` by name. Its two actual jobs run under the organization's secret scope.
No secret is retrieved, copied, echoed, or committed. No raw Claude logs, HOME, config or transcripts are uploaded.
See [GitHub organization secrets and reuse](https://docs.github.com/en/actions/how-tos/write-workflows/choose-what-workflows-do/use-secrets).

## Mock scope and known release gaps

The job downloads the latest lmmock Linux release, verifies SHA256SUMS, and uses its shipped
`examples/llm-api.lms` Anthropic Handler over real loopback HTTP. At initial qualification latest is v0.1.94.
The release's Anthropic auth check accepts x-api-key, not Ollama's bearer convention; omit optional mock apiKey
instead of pretending bearer authentication was tested. The shared Claude client still uses bearer auth.
The released scripts use a retired export surface/leading flag, so the matching **private** fixture compiler
is pinned to 0.2.448. Newer 0.2.452 cannot compile that released script unchanged.
Fixtures provide canned text/usage and simple tools, not a live model or exhaustive Claude Code tool schemas.
This no-tools probe does not qualify agent tools, thinking, caching, error recovery, or usage billing.

Run `npm test` for the offline oracle. Actions are the authoritative live proof; inspect the private
runner's job conclusions and safe JSON summaries, not only the public mock workflow's green badge.

## Recorded proof (2026-11-01)

[Organization-scoped run 41307839637](https://github.com/lmctlhq/claude-ollama-live-runner/actions/runs/41307839637)
is SUCCESS with **both live and mock jobs actually run**. It pins public executable source
`3c30d6fa5c3f2107c224d1f67a5b8fb5977388fd` and private caller `820c08642b08d12337be4681bb49a5e6217530c6`.

- Live: Claude Code 2.1.316 + `glm-5.3-flash`, exact requested reply, exit 0, reported usage 92 input / 33 output, zero cache counters.
- Live invalid-bearer control: rejected with client exit 1. No actual key is used for that control.
- Mock: latest lmmock v0.1.94 + shipped Anthropic fixture, exact reply, exit 0, synthetic usage 2 input / 2 output. Audit proves one actual /v1/messages/200 request.
- Mock wrong-reply control: HTTP 200 and client exit 0, but the exact-reply oracle rejects it. This proves the gate can fail semantically.

[Public run 41307705031](https://github.com/lmctl-ai/claude-ollama-live/actions/runs/41307705031)
is also green for mock; its live job is explicitly skipped and is not included in live qualification.
Only one successful real-model invocation was made for the proof. No tool execution, long context,
thinking controls, cache behavior or real billing accuracy is certified by this no-tools smoke test.
