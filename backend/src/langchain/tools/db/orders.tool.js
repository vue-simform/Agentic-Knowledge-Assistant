import { tool } from "langchain";
import { z } from "zod";
import { Order } from "../../../models/Order.model.js";
import { User } from "../../../models/User.model.js";
import { clampLimit, contains, toJson } from "./helpers.js";

const filterSchema = z.object({
  customerName: z.string().optional().describe("Part of the customer's name"),
  customerEmail: z.string().optional().describe("Part of the customer's email"),
  status: z.enum(["pending", "shipped", "delivered", "cancelled"]).optional(),
  fromDate: z.string().optional().describe("ISO date (YYYY-MM-DD), orders created on/after"),
  toDate: z.string().optional().describe("ISO date (YYYY-MM-DD), orders created on/before"),
});

/** Returns a Mongo filter, or null if a customer was requested but nobody matches. */
async function buildFilter({ customerName, customerEmail, status, fromDate, toDate }) {
  const f = {};
  if (customerName || customerEmail) {
    const uf = {};
    if (customerName) uf.name = contains(customerName);
    if (customerEmail) uf.email = contains(customerEmail);
    const ids = (await User.find(uf).select("_id").lean()).map((u) => u._id);
    if (!ids.length) return null;
    f.user = { $in: ids };
  }
  if (status) f.status = status;
  if (fromDate || toDate) {
    f.createdAt = {};
    const from = fromDate ? new Date(fromDate) : null;
    const to = toDate ? new Date(`${toDate}T23:59:59.999Z`) : null;
    if (from && !isNaN(from)) f.createdAt.$gte = from;
    if (to && !isNaN(to)) f.createdAt.$lte = to;
    if (!Object.keys(f.createdAt).length) delete f.createdAt; // both dates were invalid
  }
  return f;
}

export const searchOrdersTool = tool(
  async ({ limit, ...filters }) => {
    const f = await buildFilter(filters);
    if (!f) return "No matching customer found.";
    const orders = await Order.find(f)
      .populate("user", "name email")
      .sort({ createdAt: -1 })
      .limit(clampLimit(limit))
      .lean();
    return orders.length
      ? toJson(
          orders.map((o) => ({
            orderId: String(o._id),
            customer: o.user ? `${o.user.name} <${o.user.email}>` : "unknown",
            status: o.status,
            total: o.total,
            items: o.items.map((i) => `${i.quantity} x ${i.name}`),
            createdAt: o.createdAt,
          }))
        )
      : "No orders found.";
  },
  {
    name: "search_orders",
    description:
      "Look up orders by customer, status or date range. Returns order details including customer, items and total.",
    schema: filterSchema.extend({ limit: z.number().int().optional().describe("Max results (default 10, max 20)") }),
  }
);

export const orderStatsTool = tool(
  async (filters) => {
    const f = await buildFilter(filters);
    if (!f) return toJson({ orderCount: 0, totalRevenue: 0 });
    const [row] = await Order.aggregate([
      { $match: f },
      { $group: { _id: null, orderCount: { $sum: 1 }, totalRevenue: { $sum: "$total" } } },
    ]);
    return toJson({ orderCount: row?.orderCount ?? 0, totalRevenue: row?.totalRevenue ?? 0 });
  },
  {
    name: "order_stats",
    description:
      "Get the number of orders and total revenue, optionally filtered by customer, status or date range. Use for counts, totals and revenue questions.",
    schema: filterSchema,
  }
);
