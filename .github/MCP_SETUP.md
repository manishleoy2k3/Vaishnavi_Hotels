# MCP Setup

The workspace MCP configuration is in `.vscode/mcp.json`.

## Enabled Servers

- `hotel-workspace-files`: gives an agent filesystem access to this workspace through the official MCP filesystem server.
- `hotel-postgres`: connects to PostgreSQL using the `DATABASE_URL` environment variable. It will not work until a database URL is available in the environment running VS Code.
- `hotel-browser`: provides Playwright browser tools so an agent can open external websites, navigate pages, inspect accessible content, interact with controls, and capture screenshots.

## Local Setup

1. Install or enable the MCP servers from the VS Code MCP configuration UI when prompted.
2. Set `DATABASE_URL` in the VS Code process environment if database access is required.
3. Do not place `DATABASE_URL`, Razorpay secrets, SMS credentials, WhatsApp tokens, or storage keys in `.vscode/mcp.json`.
4. Restart or reload the VS Code window after changing MCP configuration.
5. Approve the browser MCP server when VS Code prompts you to install or start it.
6. Grant only the servers and workspace paths needed for the task. Browser access can reach external websites, so use it only for sites you are authorized to inspect.

The custom agent is `.github/agents/vaishnavi-hotel-builder.agent.md`. Reusable prompts are under `.github/prompts/`, scoped instructions are under `.github/instructions/`, and the domain skill is under `.github/skills/`.
