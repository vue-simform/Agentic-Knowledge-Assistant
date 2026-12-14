// Guardrail: limits on how much work the AI may do for ONE question.
// Without limits, a confused (or tricked) AI could call tools in an endless loop,
// which costs money (Gemini, web search) and ties up the server.
import { modelCallLimitMiddleware, toolCallLimitMiddleware } from "langchain";
import { env } from "../config/env.js";

/**
 * The limit rules to give to the agent. Every limit counts per question ("run"), not per conversation.
 *  - modelCallLimit: the AI may "think" at most N times. This is the hard stop: when it is
 *    reached the question fails with a friendly error instead of looping.
 *  - toolCallLimit:  at most N tool calls in total.
 *  - web_search gets its own, smaller limit because every web search costs money.
 * All three use "error": the question stops with a friendly message. (LangChain's softer "continue"
 * option ends the run silently without an answer, which would only show "could not produce an answer".)
 */
export function agentLimits({ maxModelCalls, maxToolCalls, maxWebSearches } = env) {
  return [
    modelCallLimitMiddleware({ runLimit: maxModelCalls, exitBehavior: "error" }),
    toolCallLimitMiddleware({ runLimit: maxToolCalls, exitBehavior: "error" }),
    toolCallLimitMiddleware({ toolName: "web_search", runLimit: maxWebSearches, exitBehavior: "error" }),
  ];
}

/**
 * Extra settings to pass when running the agent. LangGraph (the engine under LangChain) has its own
 * cap of 25 internal steps, and every limit rule above adds steps to each loop. Left alone, that cap
 * would stop a looping AI with an ugly "recursion" error BEFORE our model-call limit does.
 * So we raise it to a value that is always higher than what maxModelCalls can produce.
 */
export const agentRunConfig = ({ maxModelCalls } = env) => ({ recursionLimit: maxModelCalls * 10 + 10 });

/**
 * Gives one question a time limit. Combines the user's Stop button (`userSignal`, may be undefined)
 * with a timer. Returns { signal, timedOut }: pass `signal` to the agent, and call `timedOut()` after
 * an error to find out whether the timer (and not the Stop button) caused it.
 */
export function withDeadline(userSignal, ms) {
  const timer = AbortSignal.timeout(ms);
  const signal = userSignal ? AbortSignal.any([userSignal, timer]) : timer;
  return { signal, timedOut: () => timer.aborted && !userSignal?.aborted };
}
