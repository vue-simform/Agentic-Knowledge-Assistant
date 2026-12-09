// A read-only tool the AI calls to look up products in MongoDB.
import { tool } from "langchain";
import { z } from "zod";
import { Product } from "../../../models/Product.model.js";
import { clampLimit, contains, toJson } from "./helpers.js";

export const searchProductsTool = tool(
  // Runs when the AI calls the tool. Every filter is optional.
  async ({ name, category, minPrice, maxPrice, inStockOnly, sortBy, limit }) => {
    // Build the MongoDB filter from only the values the AI provided.
    const f = {};
    if (name) f.name = contains(name);
    if (category) f.category = contains(category);
    if (minPrice != null || maxPrice != null) {
      f.price = {};
      if (minPrice != null) f.price.$gte = minPrice; // $gte = greater than or equal.
      if (maxPrice != null) f.price.$lte = maxPrice; // $lte = less than or equal.
    }
    if (inStockOnly) f.stock = { $gt: 0 }; // $gt = greater than.
    // Pick the sort order (1 = low to high, -1 = high to low). Default: by name.
    const sort = { price_asc: { price: 1 }, price_desc: { price: -1 }, stock_asc: { stock: 1 } }[sortBy] ?? { name: 1 };
    // select() returns only these fields; lean() gives plain JS objects (faster, and we only read).
    const products = await Product.find(f).select("name category price stock description").sort(sort).limit(clampLimit(limit)).lean();
    return products.length ? toJson(products) : "No products found.";
  },
  {
    name: "search_products", // The name the AI uses to call this tool.
    // The AI reads this description to decide WHEN to use the tool.
    description:
      "Look up products in the database by name, category, price range or stock. Use for questions about the product catalog, prices and availability.",
    // The inputs the AI may provide (all optional).
    schema: z.object({
      name: z.string().optional(),
      category: z.string().optional(),
      minPrice: z.number().optional(),
      maxPrice: z.number().optional(),
      inStockOnly: z.boolean().optional(),
      sortBy: z.enum(["price_asc", "price_desc", "stock_asc"]).optional(),
      limit: z.number().int().optional().describe("Max results (default 10, max 20)"),
    }),
  }
);
