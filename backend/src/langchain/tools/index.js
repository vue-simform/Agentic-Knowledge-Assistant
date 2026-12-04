import { retrieverTool } from "./retriever.tool.js";
import { searchUsersTool, countUsersTool } from "./db/users.tool.js";
import { searchProductsTool } from "./db/products.tool.js";
import { searchOrdersTool, orderStatsTool } from "./db/orders.tool.js";

// Phase 2: documents (RAG) + read-only database tools. Web search / calculator come in Phase 3.
export const tools = [
  retrieverTool,
  searchUsersTool,
  countUsersTool,
  searchProductsTool,
  searchOrdersTool,
  orderStatsTool,
];
