import * as fs from "node:fs";
import * as os from "node:os";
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

// Cursor CLI resolves its chats root via CURSOR_CONFIG_DIR ->
// $XDG_CONFIG_HOME/cursor -> ~/.cursor, while Sandcastle defaults hostChatsDir
// to ~/.cursor/chats. Pin both sides to the same directory so session resume
// works on GitHub Actions Ubuntu runners where XDG_CONFIG_HOME is set.
export const resolveCursorConfigDir = (
  env: NodeJS.ProcessEnv = process.env,
  homeDir = os.homedir()
): string => {
  const configured = env.CURSOR_CONFIG_DIR?.trim();
  if (configured) return configured;
  const xdgConfigHome = env.XDG_CONFIG_HOME?.trim();
  if (xdgConfigHome) return path.join(xdgConfigHome, "cursor");
  return path.join(homeDir, ".cursor");
};

export const cursorAgent = () => {
  const configDir = resolveCursorConfigDir();
  return sandcastle.cursor("grok-4.7", {
    env: {
      CURSOR_API_KEY: required("CURSOR_API_KEY"),
      CURSOR_CONFIG_DIR: configDir,
    },
    sessionStorage: {
      hostChatsDir: path.join(configDir, "chats"),
    },
  });
};
