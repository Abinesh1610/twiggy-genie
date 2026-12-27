# Twiggy Genie — AI Food Ordering over MCP

A hackathon MVP with three parts:
- `backend/`: Spring Boot REST API for restaurants, menus, carts, orders and order status.
- `mcp-server/`: TypeScript MCP server using Streamable HTTP. It exposes food-ordering tools and calls the backend.
- `frontend/`: React + Vite chat-style UI with visible tool activity and a live cart.

## Requirements
- Java 21+
- Node.js 20+
- npm
- MongoDB is **not required** for this MVP; carts/orders are in-memory and reset when the backend restarts.

## 1. Backend
Open a terminal:
```powershell
cd backend
.\mvnw.cmd spring-boot:run
```
Backend: http://localhost:8080

Health check:
```powershell
Invoke-RestMethod http://localhost:8080/api/health
```

## 2. MCP server
Open a second terminal:
```powershell
cd mcp-server
Copy-Item .env.example .env
npm install
npm run dev
```
MCP endpoint: http://localhost:3001/mcp

Default local demo token (change before deployment):
`demo-user-token`

## 3. Frontend
Open a third terminal:
```powershell
cd frontend
Copy-Item .env.example .env
npm install
npm run dev
```
Open the Vite URL printed in terminal (normally http://localhost:5173).

## Dataset
Place the supplied hackathon dataset files in `backend/src/main/resources/data/`:
- `restaurants.json`
- `dishes.json`
- `intents.json` (optional; currently kept for reference)

The app includes small sample JSON datasets so it runs immediately. Replace the sample `restaurants.json` and `dishes.json` with the full provided dataset. The loader accepts a JSON array. If the source uses different field names, update `DatasetService.java`.

## MCP tools
- `search_restaurants`
- `get_menu`
- `create_cart`
- `add_to_cart`
- `get_cart`
- `place_order`
- `get_order_status`

Every request from MCP server includes the authenticated user ID derived from the bearer token. The demo server maps the local demo token to `demo-user`; replace this with real identity verification for production.

## Important limitations / demo notes
- Cart and order data are stored in memory; restart clears them.
- This is a hackathon demonstration, not a production payment or delivery system.
- The MCP server uses a single configurable demo bearer token. For production, validate JWTs from an identity provider and use persistent storage.
- Do not commit real API keys or secrets. Use `.env.example` as a template.

## Test logins
- Demo bearer token: `demo-user-token`
- The frontend uses local backend APIs directly for its demo experience.

## AI usage log
- AI assistance was used to scaffold the project, draft API/MCP integration code, and prepare documentation.
- Review, test and understand all generated code before submission.

## Feature status
- [x] Restaurant search and menu retrieval
- [x] Cart creation, item addition and retrieval
- [x] Order placement and status simulator
- [x] MCP Streamable HTTP endpoint
- [x] React chat-style demo with visible actions and live cart
- [ ] Persistent MongoDB storage
- [ ] Production-grade authentication
- [ ] Production deployment and end-to-end hosted validation
