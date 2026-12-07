import { retrieverTool } from "./retriever.tool.js";
import { searchUsersTool, countUsersTool } from "./db/users.tool.js";
import { searchProductsTool } from "./db/products.tool.js";
import { searchOrdersTool, orderStatsTool } from "./db/orders.tool.js";
import { calculatorTool } from "./calculator.tool.js";
import { webSearchTool } from "./webSearch.tool.js";

// Phase 3: documents (RAG) + read-only database tools + calculator + web search.
export const tools = [
  retrieverTool,
  searchUsersTool,
  countUsersTool,
  searchProductsTool,
  searchOrdersTool,
  orderStatsTool,
  calculatorTool,
  webSearchTool,
];
