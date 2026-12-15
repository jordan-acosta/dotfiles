# pi

Shared Pi configuration for [pi](https://github.com/earendil-works/pi).

| Path | What it is |
| --- | --- |
| `AGENTS.md` | Global instructions loaded in every pi session, such as the PR description format. Claude Code imports it from `~/.claude/CLAUDE.md` with `@~/.pi/agent/AGENTS.md`. |
| `extensions/subagent/` | Subagent extension. Adds a `subagent` tool that runs agents in separate `pi` processes, each with its own context. Copied from pi's bundled example (`examples/extensions/subagent/` in pi 1.4.0), with a fix for subagents that never return. See [NOTES.md](extensions/subagent/NOTES.md). |
| `settings.json` | User settings, package declarations, and the default model. |
| `mcp.json` | MCP servers available in every project. |

## One agent directory

Every machine uses the default agent directory, `~/.pi/agent`. There are no profiles and no `PI_CODING_AGENT_DIR` override.

Run `./install.sh` on each machine. The installer links the repo resources into the agent directory and backs up existing non-symlink copies to `~/dotfiles-backup/pi`.

Only these resources are linked. The agent directory also holds machine-local data that does not belong in this repo, including `auth.json`, `models.json`, `models-store.json`, `mcp-adapter.json`, `subagents.local.json`, sessions, and the npm cache.

## Cursor on the work machine

Cursor is the one machine-specific behavior. Keep the common settings on Radius and put the work setup in the machine-local shell config, such as `~/.zshrc.local`:

```sh
export PI_CURSOR_NATIVE_TOOLS=0
export PI_CURSOR_EXPOSE_BUILTIN_TOOLS=1
export PI_CURSOR_SETTING_SOURCES=none
alias pi='command pi --model cursor/sonnet-5@300k'
```

Authenticate once in pi, either through `/login` with a Cursor SDK API key or by exporting `CURSOR_API_KEY`. The key is stored in `~/.pi/agent/auth.json`, which is machine-local.

The alias sets the model for every session started from that shell, including `/new`, `/fork`, and resumed sessions. A launch that bypasses the shell config, such as an editor or a script, starts on the Radius default.

`npm:pi-cursor-sdk` is declared in the package list so every pi process loads it. A subagent runs its own `pi` process, and the subagent extension forwards `--model` but not CLI `-e` package flags. Loading Cursor only through an alias would leave subagents without the provider.

### Restricting pi-cursor-sdk tools

`PI_CURSOR_NATIVE_TOOLS=0`, `PI_CURSOR_EXPOSE_BUILTIN_TOOLS=1`, and `PI_CURSOR_SETTING_SOURCES=none` restrict Cursor to pi's configured MCP servers and pi's own builtins. They exclude Cursor's native host tools and Cursor-configured MCP from `~/.cursor/mcp.json`.

The environment variables in `~/.zshrc.local` apply to the top-level session and are inherited by subagent processes. To set them for subagents independently, put them under the `"*"` entry in `~/.pi/agent/subagents.local.json`.

This requires `pi-cursor-sdk` 0.5.4 or later. Cloud runtime rejects this opt-out, and it only restricts tools, it is not a sandbox. An exposed pi or MCP tool can still run arbitrary shell, file, or network work.

## Subagents

Subagent configuration is machine-local. The extension reads `~/.pi/agent/subagents.local.json` on every agent discovery, and the installer does not link that file.

Use it for per-agent model and thinking pins, or for environment variables that should apply to every subagent:

```json
{
  "*": {
    "thinking": "low",
    "env": {
      "PI_CURSOR_NATIVE_TOOLS": "0",
      "PI_CURSOR_EXPOSE_BUILTIN_TOOLS": "1"
    }
  },
  "orchestrator": { "model": "cursor/claude-opus-5-5@300k" },
  "worker": { "model": "cursor/claude-haiku-5-5@300k" }
}
```

An agent file that omits `model` inherits the parent session's model and thinking level. An agent that sets `model`, or a `subagents.local.json` override that sets it, uses that model instead.

## Settings and MCP

`settings.json` and `mcp.json` are symlinked into `~/.pi/agent`. Pi may update `settings.json` when it installs packages or records the last changelog version, so commit those changes if you want them shared.

The settings file configures `powerline.layout` to include `token_in` and `token_out`, and `cost.subscriptionDisplay: "reported-cost"` so the footer shows dollar cost when available instead of just `(sub)`.

The settings disable Pi's built-in MCP with `-builtin:mcp` because `pi-mcp-adapter` replaces it. Installing the adapter also turns the built-in off in Pi's settings.

### Machine-local MCP servers

`mcp.json` holds servers every machine should have. Put servers that belong on one machine in `~/.pi/agent/mcp-adapter.json`, which the installer does not link:

```json
{
  "mcpServers": {
    "notion": { "url": "https://mcp.notion.com/mcp" }
  },
  "settings": {
    "approveTools": "destructive"
  }
}
```

`pi-mcp-adapter` merges `mcpServers` from its own config with Pi's `mcp.json`, so the Radius server from the repo file and a machine-local Notion server both load.

Do not use `~/.config/mcp/mcp.json` for this in this repo. `install.sh` links `~/.config` to `config/` in the dotfiles repository, so the file would sit inside the repo working tree even though `config/*` is ignored by git. Keep machine-specific MCP servers in `~/.pi/agent/mcp-adapter.json` instead.

## Adding packages

The `packages` array in `settings.json` is the single source of truth. Pi installs any declared package that is missing when it starts.

Install and remove packages with the normal commands:

```sh
pi install npm:example
pi remove npm:example
```

Commit the resulting `settings.json` change so every machine gets it.

Keep `pi-powerline-footer` before `pi-vim` in the `packages` array. Both install custom editors, and the last one loaded wins. With powerline first, pi-vim gets the editor and powerline still renders its footer. Powerline's editor-level features such as bash mode and stash do not compose with Vim mode.

## Adding agents or extensions

Add agents under `agents/` and extensions under `extensions/`. Add each new path to `pi_links` in `install.sh` so the installer links it into the agent directory.

Agent frontmatter:

```markdown
---
name: coder
description: What the parent agent sees when choosing an agent
model: cursor/sonnet-5@300k:low
---

System prompt.
```

The `:low` suffix on `model` sets the thinking level. Agent files have no separate thinking field. Optional `tools` limits the subagent's tools, and an optional `env` map sets environment variables for its `pi` process. Omitting `model` makes the subagent inherit the parent session's model. Pi rereads agent files on every call, so no reload is needed after editing one.

## Checking which model a subagent used

The tool result only returns the subagent's final text. To confirm a model and thinking level, run what the extension runs:

```sh
pi --mode json -p --no-session --model cursor/sonnet-5@300k:low "Reply with exactly OK" \
  | rg -o '"(model|thinkingLevel)":"[^"]*"' | sort -u
```
