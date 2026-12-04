import { tool } from "langchain";
import { z } from "zod";
import { User } from "../../../models/User.model.js";
import { clampLimit, contains, toJson } from "./helpers.js";

const filterSchema = z.object({
  name: z.string().optional().describe("Part of the user's name"),
  email: z.string().optional().describe("Part of the user's email"),
  role: z.enum(["admin", "staff", "customer"]).optional(),
  city: z.string().optional(),
});

function buildFilter({ name, email, role, city }) {
  const f = {};
  if (name) f.name = contains(name);
  if (email) f.email = contains(email);
  if (role) f.role = role;
  if (city) f.city = contains(city);
  return f;
}

export const searchUsersTool = tool(
  async ({ limit, ...filters }) => {
    const users = await User.find(buildFilter(filters)).select("name email role city createdAt").limit(clampLimit(limit)).lean();
    return users.length ? toJson(users) : "No users found.";
  },
  {
    name: "search_users",
    description: "Look up users in the database by name, email, role or city. Returns user records.",
    schema: filterSchema.extend({ limit: z.number().int().optional().describe("Max results (default 10, max 20)") }),
  }
);

export const countUsersTool = tool(
  async (filters) => toJson({ count: await User.countDocuments(buildFilter(filters)) }),
  {
    name: "count_users",
    description: "Count users in the database, optionally filtered by role, city, name or email.",
    schema: filterSchema,
  }
);
