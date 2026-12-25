import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative } from "node:path";
import { describe, expect, it } from "vitest";

/**
 * Logging hygiene guard. A raw `console.*` call can leak a token, an OTP or a
 * student's address, so the app logs through `lib/logging/safe-log` (which
 * redacts). The few server-side calls below only log fixed, non-personal
 * fields (status, code, request id, redacted error info); a NEW console call
 * must either use safe-log or be reviewed and added here on purpose.
 */
const ALLOWED = new Set([
  "lib/logging/safe-log.ts",
  "lib/api/backend.ts",
  "lib/auth/server.ts",
  "app/api/bff/[...path]/route.web.ts",
]);

function walk(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    return statSync(path).isDirectory() ? walk(path) : [path];
  });
}

describe("logging hygiene", () => {
  const root = join(process.cwd(), "src");
  const files = walk(root).filter((file) => /\.(ts|tsx)$/.test(file));

  it("scans the source tree", () => {
    expect(files.length).toBeGreaterThan(100);
  });

  it("has no raw console.* outside the reviewed allow-list", () => {
    const offenders = files
      .filter((file) => /\bconsole\.(log|info|warn|error|debug)\(/.test(readFileSync(file, "utf8")))
      .map((file) => relative(root, file).replaceAll("\\", "/"))
      .filter((file) => !ALLOWED.has(file));
    expect(offenders).toEqual([]);
  });

  it("never logs a raw error message or stack in the reviewed server files", () => {
    for (const file of ["lib/api/backend.ts", "lib/auth/server.ts", "app/api/bff/[...path]/route.web.ts"]) {
      const source = readFileSync(join(root, file), "utf8");
      expect(source, file).not.toMatch(/stack:\s*error\.stack/);
      expect(source, file).not.toMatch(/message:\s*error instanceof Error \? error\.message/);
    }
  });

  it("keeps tokens and emails out of the URLs the app builds", () => {
    const authPages = ["app/[locale]/(auth)/login/page.tsx", "app/[locale]/(auth)/register/page.tsx"];
    for (const file of authPages) {
      const source = readFileSync(join(root, file), "utf8");
      expect(source, file).not.toMatch(/verify-email\?email=/);
    }
  });
});
