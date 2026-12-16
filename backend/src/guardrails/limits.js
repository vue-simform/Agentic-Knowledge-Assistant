// Limits the work the AI may do for ONE question (stops loops and cost).
import { modelCallLimitMiddleware, toolCallLimitMiddleware } from "langchain";
import { env } from "../config/env.js";

// Agent limit rules, counted per question. All use "error" so a loop ends with a friendly message.
export function agentLimits({ maxModelCalls, maxToolCalls, maxWebSearches } = env) {
  return [
    modelCallLimitMiddleware({ runLimit: maxModelCalls, exitBehavior: "error" }),
    toolCallLimitMiddleware({ runLimit: maxToolCalls, exitBehavior: "error" }),
    toolCallLimitMiddleware({ toolName: "web_search", runLimit: maxWebSearches, exitBehavior: "error" }),
  ];
}

// Raises LangGraph's 25-step cap so our model-call limit triggers first.
export const agentRunConfig = ({ maxModelCalls } = env) => ({ recursionLimit: maxModelCalls * 10 + 10 });

// Time limit for one question (Stop button + timer). timedOut() says if the timer fired.
export function withDeadline(userSignal, ms) {
  const timer = AbortSignal.timeout(ms);
  const signal = userSignal ? AbortSignal.any([userSignal, timer]) : timer;
  return { signal, timedOut: () => timer.aborted && !userSignal?.aborted };
}
