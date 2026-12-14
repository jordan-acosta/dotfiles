# pi

Shared Pi configuration and per-profile overrides for [pi](https://github.com/earendil-works/pi).

| Path | What it is |
| --- | --- |
| `shared/AGENTS.md` | Global instructions loaded in every pi session, such as the PR description format. Claude Code imports it from `~/.claude/CLAUDE.md` with `@~/.pi/agent/AGENTS.md`. |
| `shared/extensions/subagent/` | Subagent extension. Adds a `subagent` tool that runs agents in separate `pi` processes, each with its own context. Copied from pi's bundled example (`examples/extensions/subagent/` in pi 1.4.0), with a fix for subagents that never return; see [NOTES.md](shared/extensions/subagent/NOTES.md). |
| `shared/agents/coder.md` | Portable coder agent for the subagent tool. It inherits the parent session's model and thinking level. |
| `shared/packages.txt` | Third-party packages installed into every profile. |
| `profiles/personal/` | Personal settings, MCP servers and personal-only packages. |
| `profiles/work/` | Work settings, MCP servers, work-only packages, and a work-specific `coder` override pinned to `cursor/sonnet-5@300k:low`. |

## Profiles

Pi has no built-in profile switch, so this repo uses `PI_CODING_AGENT_DIR`:

- Personal uses the default `~/.pi/agent`.
- Work uses `~/.pi/work`.

On the personal machine, no environment is needed:

```sh
./install.sh
```

On the work machine, put this in the machine-local shell config, such as `~/.zshrc.local`:

```sh
export PI_PROFILE=work
export PI_CODING_AGENT_DIR="$HOME/.pi/work"
```

Then run:

```sh
./install.sh
```

If `PI_PROFILE` is omitted, it defaults to `personal`. If `PI_CODING_AGENT_DIR` is set, it overrides the default profile directory.

The main installer links the shared resources plus the selected profile's `settings.json`, `mcp.json`, and any profile-specific `agents/` or `extensions/`. It backs up existing non-symlink copies to `~/dotfiles-backup/pi`. Then it installs the packages listed in `shared/packages.txt` and the selected profile's `packages.txt`.

Set `PI_SKIP_PACKAGE_INSTALL=1` to link resources without installing packages. If `pi` is not on `PATH`, package installation is skipped.

Only those entries are linked. The agent directory also holds sessions, auth, model state and other machine-local data, which don't belong in this repo.

## Settings and MCP

Each profile's `settings.json` and `mcp.json` are symlinked into its agent directory. Pi may update `settings.json` when it installs packages or records the last changelog version, so commit those changes if you want them shared.

Both profiles configure `powerline.layout` to include `token_in` and `token_out`, and `cost.subscriptionDisplay: "reported-cost"` so the footer shows dollar cost when available instead of just `(sub)`.

The `packages.txt` manifests list what the installer adds. To uninstall a package, run `pi remove` and delete its line from the manifest so the installer does not add it back.

## Adding packages

Add packages used everywhere to `shared/packages.txt`. Add work-only or personal-only packages to the matching `profiles/<name>/packages.txt`, then rerun `./install.sh` or install them directly:

```sh
PI_CODING_AGENT_DIR="$HOME/.pi/work" pi install npm:example
```

Comments and blank lines in `packages.txt` are ignored.

Keep `pi-powerline-footer` before `pi-vim` in the package lists. Both install custom editors, and the last one loaded wins. With powerline first, pi-vim gets the editor and powerline still renders its footer; powerline's editor-level features such as bash mode and stash do not compose with Vim mode.

## Adding agents or extensions

Add shared agents under `shared/agents/` and shared extensions under `shared/extensions/`. Add profile-specific versions under `profiles/<name>/agents/` or `profiles/<name>/extensions/`; these are linked after the shared resources, so a profile file with the same name overrides the shared one.

For a new shared agent, add its path to `pi_links` in the main `install.sh`. Profile-specific agents and extensions are discovered automatically by the installer.

Agent frontmatter:

```markdown
---
name: coder
description: What the parent agent sees when choosing an agent
model: cursor/sonnet-5@300k:low
---

System prompt.
```

The `:low` suffix on `model` sets the thinking level; agent files have no separate thinking field. Optional `tools` limits the subagent's tools, and an optional `env` map sets environment variables for its `pi` process (see `profiles/work/agents/coder.md`). Omitting `model` makes the subagent inherit the parent session's model. Pi rereads agent files on every call, so no reload is needed after editing one.

## Checking which model a subagent used

The tool result only returns the subagent's final text. To confirm a model and thinking level, run what the extension runs:

```sh
pi --mode json -p --no-session --model cursor/sonnet-5@300k:low "Reply with exactly OK" \
  | rg -o '"(model|thinkingLevel)":"[^"]*"' | sort -u
```
