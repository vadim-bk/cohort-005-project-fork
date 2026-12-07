import * as fs from "node:fs";
import * as path from "node:path";
import * as sandcastle from "@ai-hero/sandcastle";

export const outputDir = (): string => process.env.OUTPUT_DIR ?? "/tmp";

export const required = (name: string): string => {
  const value = process.env[name];
  if (!value) {
    console.error(`Missing required env var: ${name}`);
    process.exit(1);
  }
  return value;
};

export const writeJson = (filename: string, value: unknown): void => {
  fs.mkdirSync(outputDir(), { recursive: true });
  fs.writeFileSync(
    path.join(outputDir(), filename),
    JSON.stringify(value, null, 2)
  );
};

export const COMPLETION_SIGNAL = "<promise>COMPLETE</promise>";
export const COMPLETION_TIMEOUT_SECONDS = 15;

export const cursorAgent = () =>
  sandcastle.cursor("grok-4.7", {
    env: {
      CURSOR_API_KEY: required("CURSOR_API_KEY"),
    },
  });
