# 3D Animated Shorts Kit

A portable bundle of skills and a custom Sketchfab MCP server for creating 3D animated Shorts, Three.js scenes, and cinematic shot direction.

## What's Included

- **`skills/claude-3d-animated-shorts/`** — Vertical (9:16) 3D animated story Shorts workflow in Three.js.
- **`skills/shot-director/`** — Film-director shot planning, camera moves, and storyboarding.
- **`skills/three-js/`** — Three.js reference and patterns.
- **`mcp-servers/sketchfab/server.py`** — Custom Sketchfab MCP server.
- **`mcp_config.json`** — Template MCP configuration for the `sketchfab` server.

---

## Agent-Guided Installation

If you are an AI agent installing this repository for a user, **do not assume paths, credentials, or scope**. Ask the user for every configuration detail before copying files or editing configs:

1. **Skills installation scope & path:**
   - Ask whether to install skills **for the current project** (e.g. `<project>/.agents/skills/`) or **globally** (e.g. `~/.gemini/config/skills/` or `~/.claude/skills/`).
   - Ask if they want all three skills (`claude-3d-animated-shorts`, `shot-director`, `three-js`) or only a subset.
2. **Sketchfab MCP server location:**
   - Ask where to place `mcp-servers/sketchfab/server.py` (default suggestion: `~/.gemini/config/mcp-servers/sketchfab/server.py`).
3. **Python 3 interpreter:**
   - Ask which `python3` binary to use (or confirm the detected `which python3` path) and ensure any required dependencies for `server.py` are installed.
4. **Sketchfab API Key:**
   - Ask the user for their `SKETCHFAB_API_KEY` (never hardcode or commit real keys).
5. **MCP config target:**
   - Ask whether to write/merge the `sketchfab` entry into the project's `.agents/mcp_config.json` or the global `~/.gemini/config/mcp_config.json`.
   - If the target `mcp_config.json` already exists, merge the `sketchfab` block into `mcpServers` without overwriting existing servers.

---

## Manual Installation

1. Copy the desired folders from `skills/` into your `.agents/skills/` (project) or `~/.gemini/config/skills/` (global).
2. Copy `mcp-servers/sketchfab/server.py` to `~/.gemini/config/mcp-servers/sketchfab/server.py` (or any path you prefer).
3. Add the `sketchfab` block from `mcp_config.json` to your `mcp_config.json`, replacing `<PYTHON3_PATH>`, `<PATH_TO_SKETCHFAB_SERVER_PY>`, and `<YOUR_SKETCHFAB_API_KEY>`.
