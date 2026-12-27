import express, { Request, Response } from "express";
import { randomUUID } from "node:crypto";
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StreamableHTTPServerTransport } from "@modelcontextprotocol/sdk/server/streamableHttp.js";
import { z } from "zod";

const app = express();
app.use(express.json());
const PORT = Number(process.env.PORT || 3001);
const BACKEND = process.env.BACKEND_URL || "http://localhost:8080";
const DEMO_TOKEN = process.env.MCP_DEMO_TOKEN || "demo-user-token";

function getUser(req: Request): string {
  const auth = req.header("authorization") || "";
  if (auth !== `Bearer ${DEMO_TOKEN}`) throw new Error("Unauthorized: provide a valid Bearer token");
  return "demo-user";
}

async function api(path: string, userId: string, init: RequestInit = {}) {
  const response = await fetch(`${BACKEND}${path}`, {
    ...init,
    headers: { "Content-Type": "application/json", "X-User-Id": userId, ...(init.headers || {}) }
  });
  const body = await response.text();
  if (!response.ok) throw new Error(body || `Backend error ${response.status}`);
  return body ? JSON.parse(body) : {};
}

function makeServer() {
  const server = new McpServer({ name: "twiggy-genie", version: "1.0.0" });

  server.tool("search_restaurants", "Search restaurants by cuisine, name or city.",
    { query: z.string().optional(), city: z.string().optional() },
    async ({ query, city }) => {
      const params = new URLSearchParams();
      if (query) params.set("q", query);
      if (city) params.set("city", city);
      const result = await api(`/api/restaurants?${params.toString()}`, "demo-user");
      return { content: [{ type: "text", text: JSON.stringify(result) }] };
    });

  server.tool("get_menu", "Get dishes for a restaurant.",
    { restaurant_id: z.string() },
    async ({ restaurant_id }) => {
      const result = await api(`/api/restaurants/${encodeURIComponent(restaurant_id)}/menu`, "demo-user");
      return { content: [{ type: "text", text: JSON.stringify(result) }] };
    });

  server.tool("create_cart", "Create a cart for one restaurant.",
    { restaurant_id: z.string() },
    async ({ restaurant_id }) => {
      const result = await api("/api/carts", "demo-user", { method:"POST", body:JSON.stringify({restaurantId:restaurant_id}) });
      return { content: [{ type:"text", text:JSON.stringify(result) }] };
    });

  server.tool("add_to_cart", "Add a dish and quantity to a cart.",
    { cart_id:z.string(), dish_id:z.string(), quantity:z.number().int().min(1).max(20) },
    async ({ cart_id, dish_id, quantity }) => {
      const result = await api(`/api/carts/${encodeURIComponent(cart_id)}/items`, "demo-user",
        { method:"POST", body:JSON.stringify({dishId:dish_id,quantity}) });
      return { content:[{type:"text",text:JSON.stringify(result)}] };
    });

  server.tool("get_cart", "View the current cart and total.",
    { cart_id:z.string() },
    async ({ cart_id }) => {
      const result = await api(`/api/carts/${encodeURIComponent(cart_id)}`, "demo-user");
      return { content:[{type:"text",text:JSON.stringify(result)}] };
    });

  server.tool("place_order", "Place an order from a non-empty cart.",
    { cart_id:z.string() },
    async ({ cart_id }) => {
      const result = await api("/api/orders", "demo-user", {method:"POST",body:JSON.stringify({cartId:cart_id})});
      return { content:[{type:"text",text:JSON.stringify(result)}] };
    });

  server.tool("get_order_status", "Get the status of an order.",
    { order_id:z.string() },
    async ({ order_id }) => {
      const result = await api(`/api/orders/${encodeURIComponent(order_id)}`, "demo-user");
      return { content:[{type:"text",text:JSON.stringify(result)}] };
    });

  return server;
}

app.get("/health", (_req, res) => res.json({status:"ok", service:"twiggy-genie-mcp"}));
app.post("/mcp", async (req: Request, res: Response) => {
  try {
    getUser(req);
    const server = makeServer();
    const transport = new StreamableHTTPServerTransport({ sessionIdGenerator: undefined });
    res.on("close", () => { void transport.close(); void server.close(); });
    await server.connect(transport);
    await transport.handleRequest(req, res, req.body);
  } catch (error) {
    res.status(401).json({ error: error instanceof Error ? error.message : "Unauthorized" });
  }
});
app.get("/mcp", (_req, res) => res.status(405).send("Use MCP Streamable HTTP POST."));
app.delete("/mcp", (_req, res) => res.status(405).send("Stateless MCP endpoint."));
app.listen(PORT, () => console.log(`Twiggy Genie MCP listening on http://localhost:${PORT}/mcp`));
