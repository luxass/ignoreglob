import { execFileSync } from "node:child_process";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, posix } from "node:path";

import { expect, it } from "vitest";

import { toGitignore, toGlob } from "../src";

// Compare file paths, not directory entries. None of the candidate paths
// need to exist for Git to determine whether they would be ignored.
it("agrees with git check-ignore for file and directory rules in both directions", () => {
  const cwd = mkdtempSync(join(tmpdir(), "ignoreglob-"));
  const paths = [
    "tmp/keep",
    "tmp/drop",
    "tmp/nested/drop",
    "dist",
    "dist/file",
    "a/dist",
    "a/dist/file",
    "build",
    "build/file",
    "a/build/file",
    "src/out",
    "src/out/file",
    "nested/src/out",
    "debug.log",
    "logs/app.log",
    "logs/keep.log",
    "a/b1",
    "a/x/y/b2",
    "a/b12",
    "src/readme.md",
  ];
  const rules = "tmp/**\n!tmp/keep\ndist/\n/build\nsrc/out\n*.log\n!keep.log\na/**/b?\n";
  const globs = toGlob(rules);
  const matches = paths.filter((path) => {
    let ignored = false;
    for (const glob of globs) {
      const negative = glob.startsWith("!");
      if (posix.matchesGlob(path, negative ? glob.slice(1) : glob)) ignored = !negative;
    }
    return ignored;
  });

  try {
    execFileSync("git", ["init", "--quiet"], { cwd });
    for (const contents of [rules, toGitignore(globs).join("\n")]) {
      writeFileSync(join(cwd, ".gitignore"), contents);
      const ignored = execFileSync(
        "git",
        ["-c", "core.excludesFile=", "check-ignore", "--no-index", "--stdin", "-z"],
        {
          cwd,
          encoding: "utf8",
          input: paths.join("\0"),
        },
      );
      expect(ignored.split("\0").filter(Boolean)).toEqual(matches);
    }
  } finally {
    rmSync(cwd, { recursive: true, force: true });
  }
});
