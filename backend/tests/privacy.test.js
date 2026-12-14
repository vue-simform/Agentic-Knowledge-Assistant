// Tests that the database tools never hand email addresses to the AI.
// The database is replaced by fake results, so no MongoDB is needed.
import { test } from "node:test";
import assert from "node:assert/strict";
import { User } from "../src/models/User.model.js";
import { Order } from "../src/models/Order.model.js";
import { hideEmails, toJson } from "../src/langchain/tools/db/helpers.js";
import { searchUsersTool } from "../src/langchain/tools/db/users.tool.js";
import { searchOrdersTool } from "../src/langchain/tools/db/orders.tool.js";

// Fake "query": remembers what was asked for (select / populate) and returns fixed rows.
function fakeQuery(rows, calls) {
  const q = {
    select(fields) { calls.select = fields; return q; },
    populate(path, fields) { calls.populate = fields; return q; },
    sort() { return q; },
    limit() { return q; },
    lean: async () => rows,
  };
  return q;
}

test("hideEmails replaces email addresses and keeps other text", () => {
  assert.equal(hideEmails("Mail rohan.mehta@example.com now"), "Mail [email hidden] now");
  assert.equal(hideEmails("a@b.co and C.D+x@mail.example.org"), "[email hidden] and [email hidden]");
  assert.equal(hideEmails("no email here, price 100"), "no email here, price 100");
});

test("toJson never outputs an email, even if a tool forgets to remove it", () => {
  const out = toJson([{ name: "Rohan", note: "contact rohan.mehta@example.com" }]);
  assert.ok(!out.includes("@"));
  assert.ok(out.includes("Rohan"));
});

test("search_users does not ask the database for the email field", async () => {
  const calls = {};
  // The fake database "leaks" an email on purpose, to prove the output is clean either way.
  const rows = [{ name: "Rohan Mehta", email: "rohan.mehta@example.com", role: "customer", city: "Mumbai" }];
  const original = User.find;
  User.find = () => fakeQuery(rows, calls);
  try {
    const out = await searchUsersTool.invoke({ city: "Mumbai" });
    assert.ok(!/email/.test(calls.select), `select should not include email, got: ${calls.select}`);
    assert.ok(!out.includes("@"), "output must not contain an email address");
    assert.ok(out.includes("Rohan Mehta"));
  } finally {
    User.find = original;
  }
});

test("search_users can still filter by email, but never shows it", async () => {
  let filter;
  const original = User.find;
  User.find = (f) => { filter = f; return fakeQuery([{ name: "Rohan Mehta", role: "customer", city: "Mumbai" }], {}); };
  try {
    const out = await searchUsersTool.invoke({ email: "rohan.mehta@example.com" });
    assert.ok(filter.email, "the email filter should still be applied");
    assert.ok(!out.includes("@"));
  } finally {
    User.find = original;
  }
});

test("search_orders shows the customer's name only, not their email", async () => {
  const calls = {};
  const rows = [
    {
      _id: "o1",
      user: { name: "Rohan Mehta", email: "rohan.mehta@example.com" },
      status: "shipped",
      total: 500,
      items: [{ quantity: 2, name: "Mouse" }],
      createdAt: "2026-01-01",
    },
  ];
  const original = Order.find;
  Order.find = () => fakeQuery(rows, calls);
  try {
    const out = await searchOrdersTool.invoke({ status: "shipped" });
    assert.ok(!/email/.test(calls.populate), `populate should not include email, got: ${calls.populate}`);
    assert.ok(!out.includes("@"), "output must not contain an email address");
    assert.equal(JSON.parse(out)[0].customer, "Rohan Mehta");
  } finally {
    Order.find = original;
  }
});
