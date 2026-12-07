import * as path from "node:path";
import * as sandcastle from "@ai-hero/sandcastle";
import { noSandbox } from "@ai-hero/sandcastle/sandboxes/no-sandbox";
import {
  COMPLETION_SIGNAL,
  COMPLETION_TIMEOUT_SECONDS,
  cursorAgent,
} from "../shared/common";

// Like the one-off implementer: the agent edits and commits, through the
// pre-commit hook; the workflow pushes and opens the PR.
await sandcastle.run({
  name: "build-ticket",
  agent: cursorAgent(),
  sandbox: noSandbox(),
  logging: { type: "stdout" },
  promptFile: path.join(import.meta.dirname, "build-prompt.md"),
  completionSignal: COMPLETION_SIGNAL,
  completionTimeoutSeconds: COMPLETION_TIMEOUT_SECONDS,
});

// A background server started by the agent (e.g. `npm run dev`) can keep
// noSandbox's stdout pipe referenced in Node's event loop after force-complete.
process.exit(0);
