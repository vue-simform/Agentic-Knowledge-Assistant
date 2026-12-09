import { retrieverTool } from "./retriever.tool.js";
import { searchUsersTool, countUsersTool } from "./db/users.tool.js";
import { searchProductsTool } from "./db/products.tool.js";
import { searchOrdersTool, orderStatsTool } from "./db/orders.tool.js";
import { calculatorTool } from "./calculator.tool.js";
import { webSearchTool } from "./webSearch.tool.js";

// Every tool the agent can choose from: documents (RAG) + read-only database tools + calculator + web search.
// To give the agent a new ability, create a tool file and add it to this list.
export const tools = [
  retrieverTool, // Search the uploaded documents.
  searchUsersTool, // Database: find users.
  countUsersTool, // Database: count users.
  searchProductsTool, // Database: find products.
  searchOrdersTool, // Database: find orders.
  orderStatsTool, // Database: order count and total revenue.
  calculatorTool, // Exact math.
  webSearchTool, // Search the internet.
];
