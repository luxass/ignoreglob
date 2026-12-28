import { execFileSync } from "node:child_process";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, posix } from "node:path";

import { expect, it } from "vitest";

import { toGitignore, toGlob } from "../src";

// Compare file paths, not directory entries. None of the candidate paths
// need to exist for Git to determine whether they would be ignored.
it("agrees with git check-ignore for file and directory rules in both directions", () => {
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

  checkGitRules(paths, rules, matches);
});

it.each([
  {
    name: "root files and nested directories with the same name",
    rules: "/dist\ndist/",
    paths: ["dist", "dist/a", "nested/dist", "nested/dist/a", "dist.txt"],
    ignored: ["dist", "dist/a", "nested/dist/a"],
  },
  {
    name: "a later exclusion overriding an exception",
    rules: "*.log\n!keep.log\n/private/keep.log",
    paths: ["keep.log", "private/keep.log", "other/keep.log", "other/app.log", "app.txt"],
    ignored: ["private/keep.log", "other/app.log"],
  },
  {
    name: "an exception below an excluded parent cannot restore the file",
    rules: "build/\n!build/keep",
    paths: ["build/keep", "build/drop", "src/build/keep", "build.txt"],
    ignored: ["build/keep", "build/drop", "src/build/keep"],
  },
  {
    name: "excluding contents allows a direct child to be restored",
    rules: "build/**\n!build/keep",
    paths: ["build/keep", "build/drop", "src/build/keep", "build/nested/drop"],
    ignored: ["build/drop", "build/nested/drop"],
  },
  {
    name: "literal markers, spaces and non-ASCII names",
    rules: "\\#draft\n\\!keep\nmy files/\nrésumé.txt",
    paths: ["#draft", "x/!keep", "my files/x", "docs/résumé.txt", "draft", "keep"],
    ignored: ["#draft", "x/!keep", "my files/x", "docs/résumé.txt"],
  },
  {
    name: "dotfiles and globstars spanning zero or more directories",
    rules: "src/**/.env?\n.cache/",
    paths: ["src/.env1", "src/a/b/.env2", "src/.env12", "nested/src/.env1", "x/.cache/log"],
    ignored: ["src/.env1", "src/a/b/.env2", "x/.cache/log"],
  },
])("preserves Git behavior: $name", ({ rules, paths, ignored }) => {
  checkGitRules(paths, rules, ignored);
});

function checkGitRules(paths: string[], rules: string, expected: string[]): void {
  const cwd = mkdtempSync(join(tmpdir(), "ignoreglob-"));
  try {
    execFileSync("git", ["init", "--quiet"], { cwd });
    for (const contents of [rules, toGitignore(toGlob(rules)).join("\n")]) {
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
      expect(ignored.split("\0").filter(Boolean), contents).toEqual(expected);
    }
  } finally {
    rmSync(cwd, { recursive: true, force: true });
  }
}
