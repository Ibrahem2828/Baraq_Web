import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

const source = readFileSync(
  path.join(process.cwd(), "src/design-system/fonts.ts"),
  "utf8",
);

describe("font loading", () => {
  it("does not make the production build download third-party fonts", () => {
    // Matches an import statement, not any mention of the module: the file's
    // own comment explains why `next/font/google` is not used here, and a
    // bare `toContain` on the source text failed on that explanation.
    expect(source).not.toMatch(/^\s*import[^;]*from\s*["']next\/font\/google["']/m);
    expect(source).not.toMatch(/require\(\s*["']next\/font\/google["']\s*\)/);
  });

  it("serves the brand face from files inside the repo", () => {
    // The guarantee the rule above is really protecting: every weight this
    // module registers resolves to a file committed under src/assets/fonts,
    // so the image builds with no network and the CSP stays `font-src 'self'`.
    const paths = [...source.matchAll(/path:\s*"([^"]+)"/g)].map((m) => m[1]);
    expect(paths.length).toBeGreaterThan(0);
    for (const rel of paths) {
      expect(rel).toMatch(/^\.\.\/assets\/fonts\//);
      const abs = path.join(process.cwd(), "src/design-system", rel);
      expect(() => readFileSync(abs)).not.toThrow();
    }
  });
});
