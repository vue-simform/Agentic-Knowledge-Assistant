import { tool } from "langchain";
import { z } from "zod";
import { Product } from "../../../models/Product.model.js";
import { clampLimit, contains, toJson } from "./helpers.js";

export const searchProductsTool = tool(
  async ({ name, category, minPrice, maxPrice, inStockOnly, sortBy, limit }) => {
    const f = {};
    if (name) f.name = contains(name);
    if (category) f.category = contains(category);
    if (minPrice != null || maxPrice != null) {
      f.price = {};
      if (minPrice != null) f.price.$gte = minPrice;
      if (maxPrice != null) f.price.$lte = maxPrice;
    }
    if (inStockOnly) f.stock = { $gt: 0 };
    const sort = { price_asc: { price: 1 }, price_desc: { price: -1 }, stock_asc: { stock: 1 } }[sortBy] ?? { name: 1 };
    const products = await Product.find(f).select("name category price stock description").sort(sort).limit(clampLimit(limit)).lean();
    return products.length ? toJson(products) : "No products found.";
  },
  {
    name: "search_products",
    description:
      "Look up products in the database by name, category, price range or stock. Use for questions about the product catalog, prices and availability.",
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
