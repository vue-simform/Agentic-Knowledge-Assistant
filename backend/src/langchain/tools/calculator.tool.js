// A tool the AI calls for any math, because language models are unreliable at arithmetic.
import { tool } from "langchain";
import { z } from "zod";
// mathjs is a library that safely evaluates math expressions like "(120 + 80) * 0.18".
import { create, all } from "mathjs";

// Sandboxed mathjs: disable anything that can parse/evaluate code or define units.
// The AI (and so the user) decides the expression, so we must not let it run arbitrary code.
const math = create(all);
const safeEvaluate = math.evaluate; // keep a reference before the exposed functions are disabled
// Functions that are replaced below with ones that just throw an error.
const unsafe = ["import", "createUnit", "evaluate", "parse", "simplify", "derivative", "resolve"];
math.import(
  Object.fromEntries(unsafe.map((name) => [name, () => { throw new Error(`Function ${name} is disabled`); }])),
  { override: true } // Replace the real functions with the blocked versions.
);

export const calculatorTool = tool(
  // Runs when the AI calls the tool with { expression }.
  async ({ expression }) => {
    try {
      const result = safeEvaluate(expression);
      // Round to 12 significant digits to hide floating point noise (e.g. 0.1 + 0.2 = 0.30000000000000004).
      return String(typeof result === "number" ? Number(result.toPrecision(12)) : math.format(result, { precision: 12 }));
    } catch (err) {
      // Send the problem back to the AI as text, so it can fix the expression and try again.
      return `Could not evaluate the expression: ${err.message}`;
    }
  },
  {
    name: "calculator", // The name the AI uses to call this tool.
    // The AI reads this description to decide WHEN to use the tool.
    description:
      "Evaluate a mathematical expression exactly (arithmetic, percentages, averages, rounding, etc.). Use this for any calculation instead of computing in your head. Example: '1005118 * 0.18' or 'round(31393 / 3, 2)'.",
    // The input the AI must provide: the expression as text.
    schema: z.object({ expression: z.string().describe("A math expression, e.g. '(120 + 80) * 0.18'") }),
  }
);
