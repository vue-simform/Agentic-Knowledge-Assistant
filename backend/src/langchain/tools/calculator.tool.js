import { tool } from "langchain";
import { z } from "zod";
import { create, all } from "mathjs";

// Sandboxed mathjs: disable anything that can parse/evaluate code or define units.
const math = create(all);
const safeEvaluate = math.evaluate; // keep a reference before the exposed functions are disabled
const unsafe = ["import", "createUnit", "evaluate", "parse", "simplify", "derivative", "resolve"];
math.import(
  Object.fromEntries(unsafe.map((name) => [name, () => { throw new Error(`Function ${name} is disabled`); }])),
  { override: true }
);

export const calculatorTool = tool(
  async ({ expression }) => {
    try {
      const result = safeEvaluate(expression);
      return String(typeof result === "number" ? Number(result.toPrecision(12)) : math.format(result, { precision: 12 }));
    } catch (err) {
      return `Could not evaluate the expression: ${err.message}`;
    }
  },
  {
    name: "calculator",
    description:
      "Evaluate a mathematical expression exactly (arithmetic, percentages, averages, rounding, etc.). Use this for any calculation instead of computing in your head. Example: '1005118 * 0.18' or 'round(31393 / 3, 2)'.",
    schema: z.object({ expression: z.string().describe("A math expression, e.g. '(120 + 80) * 0.18'") }),
  }
);
