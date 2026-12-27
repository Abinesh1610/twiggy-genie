# Architecture

```mermaid
flowchart LR
  U[User] --> W[React Genie Web App]
  W -->|REST| B[Spring Boot Commerce API]
  A[AI Assistant / MCP Client] -->|Streamable HTTP + Bearer token| M[MCP Server]
  M -->|REST + X-User-Id| B
  B --> D[(Dataset JSON)]
  B --> C[In-memory Cart Store]
  B --> O[In-memory Order Store]
```

## Components
1. **Frontend** — React/Vite chat-style interface. It shows the user's request, activity messages and the current cart. For a deterministic demo, it calls the same commerce REST endpoints.
2. **Commerce API** — Spring Boot REST service. Dataset files are loaded at startup. Cart and order state are held in memory.
3. **MCP server** — TypeScript server exposing Streamable HTTP at `/mcp`. It checks a bearer token, maps it to a user identity and invokes the backend REST API.

## Data model
- Restaurant: `id`, `name`, `city`, `cuisine`, `description`, `lat`, `lng`, `rating`, `open_hours`, `is_open`, `price_band`.
- Dish: `id`, `restaurant_id`, `name`, `description`, `price`, `category`, `is_available`.
- Cart: `id`, `user_id`, `restaurant_id`, `items[]`, `total`.
- Order: `id`, `user_id`, `cart_id`, `status`, `total`, `created_at`.

## Trade-offs
- JSON dataset loading avoids requiring a database service during the short hackathon build.
- In-memory carts/orders make local setup easy but are not durable across restarts.
- The demo token is deliberately simple for local testing; hosted use should validate real user credentials.
- MCP tools call the same REST API as the frontend, keeping commerce rules in one place.
