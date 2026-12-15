// Tests for step 4: the AI may not run forever, call endless tools or cost endless money.
// A scripted fake model (no Gemini, no MongoDB) plays an AI that never stops asking for tools.
import { test } from "node:test";
import assert from "node:assert/strict";
import { createAgent, tool } from "langchain";
import { fakeModel } from "@langchain/core/testing";
import { AIMessage } from "@langchain/core/messages";
import { z } from "zod";
import { agentLimits, agentRunConfig, withDeadline } from "../src/guardrails/limits.js";
import { friendlyError } from "../src/utils/friendlyError.js";

// "Very high" for the limits a test is NOT about, so only one limit can trigger.
const HIGH = 1000;
const isLimitError = (err) => ["ModelCallLimitMiddlewareError", "ToolCallLimitExceededError"].includes(err.name);

// A tool that counts how many times it really ran.
function makeTool(name, counter) {
  return tool(async () => { counter.n++; return "result"; }, { name, description: "test tool", schema: z.object({ q: z.string().optional() }) });
}
const toolCall = (name) => new AIMessage({ content: "", tool_calls: [{ name, args: { q: "x" }, id: `id${Math.random()}` }] });

// A model that asks for `name` over and over (50 times), never giving a final answer.
function loopingModel(name) {
  const m = fakeModel();
  for (let i = 0; i < 50; i++) m.respond(() => toolCall(name));
  return m;
}

// Builds an agent exactly like agent.js does (same limit rules), with a fake model and one test tool.
function setup(toolName, limits) {
  const runs = { n: 0 };
  const model = loopingModel(toolName);
  const agent = createAgent({ model, tools: [makeTool(toolName, runs)], middleware: agentLimits(limits) });
  return { runs, model, agent, config: agentRunConfig(limits) };
}
const ask = { messages: [{ role: "user", content: "hi" }] };

test("a looping AI is stopped: the model is called at most maxModelCalls times", async () => {
  const { model, agent, config } = setup("lookup", { maxModelCalls: 4, maxToolCalls: HIGH, maxWebSearches: HIGH });
  await assert.rejects(agent.invoke(ask, config), (err) => err.name === "ModelCallLimitMiddlewareError");
  assert.equal(model.callCount, 4);
});

test("tools really run at most maxToolCalls times, the next call is refused", async () => {
  const { runs, agent, config } = setup("lookup", { maxModelCalls: HIGH, maxToolCalls: 3, maxWebSearches: HIGH });
  await assert.rejects(agent.invoke(ask, config), (err) => err.name === "ToolCallLimitExceededError");
  assert.equal(runs.n, 3);
});

test("web_search has its own, smaller limit", async () => {
  const { runs, agent, config } = setup("web_search", { maxModelCalls: HIGH, maxToolCalls: HIGH, maxWebSearches: 1 });
  await assert.rejects(agent.invoke(ask, config), (err) => err.name === "ToolCallLimitExceededError");
  assert.equal(runs.n, 1);
});

test("the limit also stops a streaming run (the way the chat uses the agent)", async () => {
  const { agent, config } = setup("lookup", { maxModelCalls: 4, maxToolCalls: HIGH, maxWebSearches: HIGH });
  const stream = await agent.stream(ask, { streamMode: ["messages", "updates"], ...config });
  await assert.rejects(async () => { for await (const _ of stream); }, (err) => err.name === "ModelCallLimitMiddlewareError");
});

test("with the real default limits, a loop ends with OUR limit error, not LangGraph's recursion error", async () => {
  const { agent, config } = setup("lookup", undefined);
  await assert.rejects(agent.invoke(ask, config), isLimitError);
});

test("the model-call limit works at its real default size (needs the raised recursion cap)", async () => {
  // Tool limit made huge so that only the model-call limit (default 8) can stop the loop.
  const { model, agent, config } = setup("lookup", { maxModelCalls: 8, maxToolCalls: HIGH, maxWebSearches: HIGH });
  await assert.rejects(agent.invoke(ask, config), (err) => err.name === "ModelCallLimitMiddlewareError");
  assert.equal(model.callCount, 8);
});

test("without the raised cap, LangGraph's own cap would stop the loop first (why agentRunConfig exists)", async () => {
  const { agent } = setup("lookup", { maxModelCalls: 8, maxToolCalls: HIGH, maxWebSearches: HIGH });
  await assert.rejects(agent.invoke(ask), (err) => err.name === "GraphRecursionError");
});

test("a normal question (one tool, then an answer) is not affected", async () => {
  const runs = { n: 0 };
  const model = fakeModel().respond(() => toolCall("lookup")).respond(new AIMessage("The answer is 42."));
  const agent = createAgent({ model, tools: [makeTool("lookup", runs)], middleware: agentLimits() });
  const out = await agent.invoke(ask, agentRunConfig());
  assert.equal(out.messages.at(-1).content, "The answer is 42.");
  assert.equal(runs.n, 1);
});

test("withDeadline: aborts after the time limit and says it was a timeout", async () => {
  const d = withDeadline(undefined, 50);
  assert.equal(d.signal.aborted, false);
  await new Promise((r) => setTimeout(r, 120));
  assert.equal(d.signal.aborted, true);
  assert.equal(d.timedOut(), true);
});

test("withDeadline: the user's Stop button still works and is not reported as a timeout", () => {
  const user = new AbortController();
  const d = withDeadline(user.signal, 10_000);
  user.abort();
  assert.equal(d.signal.aborted, true);
  assert.equal(d.timedOut(), false);
});

test("friendly messages for the new limit and timeout errors", () => {
  for (const name of ["ModelCallLimitMiddlewareError", "ToolCallLimitExceededError"]) {
    const limit = friendlyError(Object.assign(new Error("limit reached"), { name }));
    assert.match(limit.message, /too many steps/i);
  }
  const slow = friendlyError(Object.assign(new Error("Request timed out"), { name: "TimeoutError" }));
  assert.match(slow.message, /too long/i);
  assert.equal(slow.status, 504);
});
