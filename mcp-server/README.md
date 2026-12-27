# Twiggy Genie MCP server

Streamable HTTP endpoint: `POST /mcp`

Local auth:
`Authorization: Bearer demo-user-token`

The server exposes restaurant search, menu, cart and order tools. Set `MCP_DEMO_TOKEN` to a private value before deployment. This sample maps the configured demo token to a single `demo-user`; replace with verified identity/JWT validation for production.
