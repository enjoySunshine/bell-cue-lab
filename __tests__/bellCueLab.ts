import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { join } from "node:path";

const root = join(__dirname, "..");

describe("bell-cue-lab stage ledger", () => {
  test("the standalone verification ledger passes all exact-value checks", () => {
    const output = execFileSync(process.execPath, [join(root, "verify", "bell-cue.mjs")], {
      cwd: root,
      encoding: "utf8"
    });

    expect(output).toMatch(/All \d+ bell-cue checks passed/);
    expect(output).not.toContain("FAIL");
  });

  test("index.html simultaneously mounts the two required full-precision cells", () => {
    const html = readFileSync(join(root, "index.html"), "utf8");

    expect(html).toContain('id="rect-energy-value">3.3800001066923153</p>');
    expect(html).toContain('id="hanning-centroid-value">3.0966622469418246</p>');
    expect(html).toContain("bell-cue-lab.data.js");
    expect(html).toContain("./dist/web/meyda.js");
  });
});
