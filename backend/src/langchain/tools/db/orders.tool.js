// Read-only tools the AI calls to look up orders and order totals in MongoDB.
import { tool } from "langchain";
import { z } from "zod";
import { Order } from "../../../models/Order.model.js";
import { User } from "../../../models/User.model.js";
import { clampLimit, contains, toJson } from "./helpers.js";

// The filters the AI may use. All are optional; .describe() text helps the AI fill them in correctly.
const filterSchema = z.object({
  customerName: z.string().optional().describe("Part of the customer's name"),
  customerEmail: z.string().optional().describe("Part of the customer's email (only used to find the customer; emails are never shown)"),
  status: z.enum(["pending", "shipped", "delivered", "cancelled"]).optional(),
  fromDate: z.string().optional().describe("ISO date (YYYY-MM-DD), orders created on/after"),
  toDate: z.string().optional().describe("ISO date (YYYY-MM-DD), orders created on/before"),
});

/** Returns a Mongo filter, or null if a customer was requested but nobody matches. */
async function buildFilter({ customerName, customerEmail, status, fromDate, toDate }) {
  const f = {};
  // Orders only store the user's id, so first find the matching users, then filter orders by those ids.
  if (customerName || customerEmail) {
    const uf = {};
    if (customerName) uf.name = contains(customerName);
    if (customerEmail) uf.email = contains(customerEmail);
    const ids = (await User.find(uf).select("_id").lean()).map((u) => u._id);
    if (!ids.length) return null; // No such customer, so there can be no orders.
    f.user = { $in: ids };
  }
  if (status) f.status = status;
  // Date range: from the start of fromDate until the very end of toDate.
  if (fromDate || toDate) {
    f.createdAt = {};
    const from = fromDate ? new Date(fromDate) : null;
    const to = toDate ? new Date(`${toDate}T23:59:59.999Z`) : null;
    // isNaN(date) is true for an invalid date, so bad input from the AI is ignored.
    if (from && !isNaN(from)) f.createdAt.$gte = from;
    if (to && !isNaN(to)) f.createdAt.$lte = to;
    if (!Object.keys(f.createdAt).length) delete f.createdAt; // both dates were invalid
  }
  return f;
}

// Tool: list orders that match the filters (newest first).
export const searchOrdersTool = tool(
  // Runs when the AI calls the tool. "limit" is split off; the rest are filters.
  async ({ limit, ...filters }) => {
    const f = await buildFilter(filters);
    if (!f) return "No matching customer found.";
    const orders = await Order.find(f)
      .populate("user", "name") // Replace the user id with the user's name (never the email: it is private).
      .sort({ createdAt: -1 }) // Newest first.
      .limit(clampLimit(limit))
      .lean(); // Plain JS objects (faster, and we only read).
    return orders.length
      ? toJson(
          // Keep only the fields the AI needs, in an easy-to-read shape.
          orders.map((o) => ({
            orderId: String(o._id),
            customer: o.user?.name ?? "unknown",
            status: o.status,
            total: o.total,
            items: o.items.map((i) => `${i.quantity} x ${i.name}`),
            createdAt: o.createdAt,
          }))
        )
      : "No orders found.";
  },
  {
    name: "search_orders", // The name the AI uses to call this tool.
    // The AI reads this description to decide WHEN to use the tool.
    description:
      "Look up orders by customer, status or date range. Returns order details including customer, items and total.",
    schema: filterSchema.extend({ limit: z.number().int().optional().describe("Max results (default 10, max 20)") }),
  }
);

// Tool: count orders and add up their revenue for the given filters.
export const orderStatsTool = tool(
  async (filters) => {
    const f = await buildFilter(filters);
    if (!f) return toJson({ orderCount: 0, totalRevenue: 0 });
    // Aggregation: keep matching orders ($match), then combine them into one row ($group with _id: null).
    const [row] = await Order.aggregate([
      { $match: f },
      { $group: { _id: null, orderCount: { $sum: 1 }, totalRevenue: { $sum: "$total" } } },
    ]);
    // If nothing matched there is no row, so fall back to 0.
    return toJson({ orderCount: row?.orderCount ?? 0, totalRevenue: row?.totalRevenue ?? 0 });
  },
  {
    name: "order_stats",
    description:
      "Get the number of orders and total revenue, optionally filtered by customer, status or date range. Use for counts, totals and revenue questions.",
    schema: filterSchema,
  }
);
