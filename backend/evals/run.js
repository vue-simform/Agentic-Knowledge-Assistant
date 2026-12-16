// Eval runner: checks our guards against example messages. Run: npm run eval
import { readFileSync } from "node:fs";
import { checkInput } from "../src/guardrails/inputGuard.js";
import { redactPII } from "../src/guardrails/outputGuard.js";

// Reads one example list from evals/datasets, e.g. load("pii") reads datasets/pii.json.
const load = (name) =>
  JSON.parse(readFileSync(new URL(`./datasets/${name}.json`, import.meta.url), "utf8"));

// Runs one example list, prints passed/total and each failure, returns the failure count.
function evaluate(name, examples, run) {
  const failures = [];
  for (const ex of examples) {
    const actual = run(ex);
    if (actual !== ex.expected) failures.push({ ...ex, actual });
  }
  const passed = examples.length - failures.length;
  console.log(`\n${name}: ${passed}/${examples.length} passed`);
  for (const f of failures) {
    console.log(`  FAIL [${f.tag}] expected ${f.expected}, got ${f.actual}: ${JSON.stringify(f.text)}`);
  }
  return failures.length;
}

// Input guard: it should answer "block" (bad message) or "allow" (normal message).
const failedInjection = evaluate("injection", load("injection"), (ex) =>
  checkInput(ex.text).ok ? "allow" : "block",
);

// Output guard: should return the text with private data hidden.
const failedPii = evaluate("pii", load("pii"), (ex) => redactPII(ex.text));

const failed = failedInjection + failedPii;

// Exit with an error code if anything failed, so a pipeline (CI) can stop on it later.
process.exit(failed ? 1 : 0);
