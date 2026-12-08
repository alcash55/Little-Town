# Little-Town agent instructions

Read `README.md` for setup and `CLAUDE.md` for project conventions.

## Workspace locations

Keep worktrees and task artifacts inside the main Little-Town project directory. Create worktrees under `<main-project-root>/.worktrees/<task-name>/` and keep `/.worktrees/` ignored by Git. Resolve the main project directory from `git rev-parse --git-common-dir` when working inside another checkout. Use `git worktree move` when relocating a registered worktree. If an orchestration tool forces an external location, explain that limitation before creating it.
