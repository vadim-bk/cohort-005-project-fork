import * as path from "node:path";
import * as sandcastle from "@ai-hero/sandcastle";
import { noSandbox } from "@ai-hero/sandcastle/sandboxes/no-sandbox";
import { cursorAgent, writeJson } from "../shared/common";
import { extractionPrompt } from "../shared/extraction-prompt";
import { runWithExtraction } from "../shared/run-with-extraction";
import { explorePlanSchema } from "./plan-schema";

const result = await runWithExtraction({
  name: "explore",
  agent: cursorAgent(),
  sandbox: noSandbox(),
  logging: { type: "stdout" },
  promptFile: path.join(import.meta.dirname, "prompt.md"),
  output: sandcastle.Output.object({ tag: "plan", schema: explorePlanSchema }),
  extractionPrompt: extractionPrompt("plan", explorePlanSchema),
});

writeJson("plan.json", result.output);

// A background server started by the agent (e.g. `npm run dev`) can keep
// noSandbox's stdout pipe referenced in Node's event loop after force-complete.
process.exit(0);
