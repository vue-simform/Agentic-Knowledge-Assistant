// Eval runner: sends every example in a dataset through the real guard and scores it.
// Run with: pnpm --filter backend eval   (or: node evals/run.js)
import { readFileSync } from "node:fs";
import { checkInput } from "../src/guardrails/inputGuard.js";
import { redactPII } from "../src/guardrails/outputGuard.js";

const load = (name) =>
  JSON.parse(readFileSync(new URL(`./datasets/${name}.json`, import.meta.url), "utf8"));

// Runs one dataset. `run(example)` returns the guard's actual answer ("block" or "allow").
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

// Injection: the guard should return "block" or "allow".
const failedInjection = evaluate("injection", load("injection"), (ex) =>
  checkInput(ex.text).ok ? "allow" : "block",
);

// PII: the guard should return the text with private data replaced, e.g. "[email hidden]".
const failedPii = evaluate("pii", load("pii"), (ex) => redactPII(ex.text));

const failed = failedInjection + failedPii;

// Non-zero exit when something fails, so this can be used in CI later.
process.exit(failed ? 1 : 0);
