# π

## Profiles

Personal and work configurations live in separate Pi agent directories. The
personal profile uses the default `~/.pi/agent`; the work profile uses
`~/.pi/work` via `PI_CODING_AGENT_DIR`. Shared resources and package manifests
are in `pi/shared/`; profile-specific settings, MCP servers, agents, extensions
and packages are in `pi/profiles/`. See `pi/README.md` for installation.

## Extensions

### Custom

- subagents (based on included example)
- portable coder agent; work profile overrides it with the Cursor model

### Shared third-party

- npm:pi-vim
- npm:@narumitw/pi-analytics
- npm:pi-lsp-extension
- npm:pi-powerline-footer
- npm:pi-memory

### Work-only

- npm:pi-cursor-sdk

Related:

- https://github.com/tobi/qmd

### Todo

- https://pi.dev/packages/context-mode
- https://www.npmjs.com/package/billion-context

## Codemode

- https://pi.dev/docs/latest/codemode
- https://bellard.org/quickjs/

## Sub-Agents

## Decision models
