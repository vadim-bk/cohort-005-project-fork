import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { cursorAgent, resolveCursorConfigDir } from "./common";

const originalEnv = { ...process.env };
const tempDirs: string[] = [];

const makeTempDir = (): string => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "cursor-agent-test-"));
  tempDirs.push(dir);
  return dir;
};

afterEach(() => {
  for (const key of Object.keys(process.env)) {
    if (!(key in originalEnv)) delete process.env[key];
  }
  Object.assign(process.env, originalEnv);
  while (tempDirs.length > 0) {
    const dir = tempDirs.pop();
    if (dir) fs.rmSync(dir, { recursive: true, force: true });
  }
});

describe("resolveCursorConfigDir", () => {
  it("prefers CURSOR_CONFIG_DIR over XDG_CONFIG_HOME and HOME", () => {
    expect(
      resolveCursorConfigDir(
        {
          CURSOR_CONFIG_DIR: "/custom/cursor",
          XDG_CONFIG_HOME: "/home/runner/.config",
        },
        "/home/runner"
      )
    ).toBe("/custom/cursor");
  });

  it("uses XDG_CONFIG_HOME/cursor when CURSOR_CONFIG_DIR is unset or blank", () => {
    expect(
      resolveCursorConfigDir(
        {
          CURSOR_CONFIG_DIR: "   ",
          XDG_CONFIG_HOME: "/home/runner/.config",
        },
        "/home/runner"
      )
    ).toBe("/home/runner/.config/cursor");
  });

  it("falls back to ~/.cursor when neither CURSOR_CONFIG_DIR nor XDG_CONFIG_HOME is set", () => {
    expect(resolveCursorConfigDir({}, "/home/runner")).toBe(
      "/home/runner/.cursor"
    );
  });
});

describe("cursorAgent", () => {
  it("aligns CURSOR_CONFIG_DIR with Sandcastle's hostChatsDir when XDG_CONFIG_HOME is set", async () => {
    const xdgConfigHome = makeTempDir();
    const sessionId = "5fe4e9a4-4850-4d10-921c-480ee336ad89";
    const storePath = path.join(
      xdgConfigHome,
      "cursor",
      "chats",
      "workspace-hash",
      sessionId,
      "store.db"
    );
    fs.mkdirSync(path.dirname(storePath), { recursive: true });
    fs.writeFileSync(storePath, "");

    delete process.env.CURSOR_CONFIG_DIR;
    process.env.XDG_CONFIG_HOME = xdgConfigHome;
    process.env.CURSOR_API_KEY = "test-key";

    const agent = cursorAgent();
    const found = await agent.sessionStorage.findByIdOnHost(sessionId);

    expect(agent.env.CURSOR_CONFIG_DIR).toBe(
      path.join(xdgConfigHome, "cursor")
    );
    expect(found).toEqual({
      path: storePath,
      searchedRoot: path.join(xdgConfigHome, "cursor", "chats"),
    });
  });
});
