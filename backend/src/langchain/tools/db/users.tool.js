// Read-only tools the AI calls to look up and count users in MongoDB.
import { tool } from "langchain";
import { z } from "zod";
import { User } from "../../../models/User.model.js";
import { clampLimit, contains, toJson } from "./helpers.js";

// Optional filters the AI may use; .describe() helps it fill them in.
const filterSchema = z.object({
  name: z.string().optional().describe("Part of the user's name"),
  email: z.string().optional().describe("Part of the user's email (only used to find a user; emails are never shown)"),
  role: z.enum(["admin", "staff", "customer"]).optional(),
  city: z.string().optional(),
});

// Turns the AI's filters into a MongoDB filter (provided values only).
function buildFilter({ name, email, role, city }) {
  const f = {};
  if (name) f.name = contains(name); // Partial, case-insensitive match.
  if (email) f.email = contains(email);
  if (role) f.role = role; // Exact match.
  if (city) f.city = contains(city);
  return f;
}

// Tool: list users that match the filters.
export const searchUsersTool = tool(
  // Runs when the AI calls the tool. "limit" is split off; the rest are filters.
  async ({ limit, ...filters }) => {
    // Only these fields are selected; email is left out on purpose (private).
    const users = await User.find(buildFilter(filters)).select("name role city createdAt").limit(clampLimit(limit)).lean();
    return users.length ? toJson(users) : "No users found.";
  },
  {
    name: "search_users", // The name the AI uses to call this tool.
    // The AI reads this description to decide WHEN to use the tool.
    description:
      "Look up users in the database by name, email, role or city. Returns name, role and city. Email addresses are private and are never returned.",
    schema: filterSchema.extend({ limit: z.number().int().optional().describe("Max results (default 10, max 20)") }),
  }
);

// Tool: count the users that match the filters (use this instead of listing them all).
export const countUsersTool = tool(
  async (filters) => toJson({ count: await User.countDocuments(buildFilter(filters)) }),
  {
    name: "count_users",
    description: "Count users in the database, optionally filtered by role, city, name or email.",
    schema: filterSchema,
  }
);
