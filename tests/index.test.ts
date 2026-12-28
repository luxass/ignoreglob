import { describe, expect, it } from "vitest";

import { toGitignore, toGlob } from "../src";
import { toGlobFile } from "../src/fs";

describe("toGlob", () => {
  it.each([
    ["dist", ["**/dist", "**/dist/**"]],
    ["dist/", ["**/dist/**"]],
    ["/dist", ["dist", "dist/**"]],
    ["/dist/", ["dist/**"]],
    ["src/out", ["src/out", "src/out/**"]],
    ["*.log", ["**/*.log", "**/*.log/**"]],
    ["a/**/b?", ["a/**/b?", "a/**/b?/**"]],
    ["foo/**", ["foo/**/*"]],
    ["**", ["**"]],
    ["\\#notes", ["**/#notes", "**/#notes/**"]],
    ["\\!keep", ["**/!keep", "**/!keep/**"]],
    ["/!literal", ["\\!literal", "\\!literal/**"]],
    ["/.env", [".env", ".env/**"]],
    [".cache/", ["**/.cache/**"]],
    ["/packages/*/dist/", ["packages/*/dist/**"]],
    ["**/logs/", ["**/logs/**"]],
    ["!src/**/keep?.ts", ["!src/**/keep?.ts", "!src/**/keep?.ts/**"]],
    ["!/build/", ["!build/**"]],
    ["!build/**", ["!build/**/*"]],
    ["/#local", ["\\#local", "\\#local/**"]],
    ["!\\!important", ["!**/!important", "!**/!important/**"]],
    ["résumé/日本語.txt", ["résumé/日本語.txt", "résumé/日本語.txt/**"]],
    [" #name", ["**/ #name", "**/ #name/**"]],
    ["file#1", ["**/file#1", "**/file#1/**"]],
    ["with spaces  ", ["**/with spaces", "**/with spaces/**"]],
  ] as const)("converts %s", (rule, expected) => {
    expect(toGlob(rule)).toEqual(expected);
  });

  it("preserves exception order across comments, empty lines and CRLF", () => {
    expect(toGlob("\uFEFF# comment\r\n\r\n/build/\r\n  \r\n*.log\r\n!keep.log\r\n")).toEqual([
      "build/**",
      "**/*.log",
      "**/*.log/**",
      "!**/keep.log",
      "!**/keep.log/**",
    ]);
  });

  it("skips comments before validating pattern syntax", () => {
    expect(toGlob("\uFEFF# [metadata]\r\n# {a,b}\n   \n")).toEqual([]);
  });

  it("does not remove repeated exclusions after an exception", () => {
    expect(toGlob("cache/\n!cache/\ncache/")).toEqual([
      "**/cache/**",
      "!**/cache/**",
      "**/cache/**",
    ]);
  });

  it.each(["/", "!", "**/", "dir/**/", "name\\ "])("rejects invalid rule %j", (rule) => {
    expect(() => toGlob(rule)).toThrow(SyntaxError);
  });

  it("returns no patterns for an empty file", () => {
    expect(toGlob("")).toEqual([]);
  });
});

describe("toGitignore", () => {
  it.each([
    ["*.log", "/*.log"],
    ["**/*.log", "*.log"],
    ["dist/**", "/dist/"],
    ["dist/**/*", "/dist/**"],
    ["**/dist/**", "dist/"],
    [".env", "/.env"],
    ["**/.cache/**", ".cache/"],
    ["!build/**", "!/build/"],
    ["!build/**/*", "!/build/**"],
    ["!**/!literal", "!\\!literal"],
    ["\\!literal", "/!literal"],
    ["\\#literal", "/#literal"],
    ["**/src/index.ts", "/**/src/index.ts"],
    ["!**/keep.log", "!keep.log"],
    ["src/**/out?", "/src/**/out?"],
    ["**/#file", "\\#file"],
    ["**/!file", "\\!file"],
    ["**", "**"],
  ])("converts %s", (glob, expected) => {
    expect(toGitignore(glob)).toEqual([expected]);
  });

  it("accepts an empty list", () => {
    expect(toGitignore([])).toEqual([]);
  });

  it("folds negative pairs without changing the caller's array", () => {
    const globs = Object.freeze(["**/*.log", "!**/keep.log", "!**/keep.log/**"]);
    expect(toGitignore(globs)).toEqual(["*.log", "!keep.log"]);
  });

  it("does not fold a subtree across an intervening exception", () => {
    expect(toGitignore(["out", "!out/keep", "out/**"])).toEqual(["/out", "!/out/keep", "/out/"]);
  });

  it("only combines adjacent pairs with the same sign", () => {
    expect(toGitignore(["out", "!out/**", "out/**", "tmp", "tmp/**"])).toEqual([
      "/out",
      "!/out/",
      "/out/",
      "/tmp",
    ]);
  });

  it("round-trips an ordered list of canonical Git rules", () => {
    const rules = ["dist", "/build/", "*.log", "!keep.log", "\\!literal", "a/", "/src/**/cache"];
    expect(toGitignore(toGlob(rules.join("\n")))).toEqual(rules);
  });

  it.each(["/absolute", "dir/", "!!foo", "a\nb", ""])("rejects an invalid glob %j", (glob) => {
    expect(() => toGitignore(glob)).toThrow(SyntaxError);
  });
});

it.each(["a//b", "a/../b", "./a", "a**b", "**/**", "a\\b", "[ab]", "*.{ts,js}", "@(foo|bar)", "!"])(
  "rejects unsupported syntax in either direction: %s",
  (pattern) => {
    expect(() => toGlob(pattern)).toThrow(SyntaxError);
    expect(() => toGitignore(pattern)).toThrow(SyntaxError);
  },
);

it.each(["a\0b", "a\rb", "a/./b", "a/..", "src/**/**/file", "foo\\*", "!(a|b)"])(
  "rejects an unsupported pattern inside a list instead of returning partial output: %j",
  (pattern) => {
    expect(() => toGlob("valid\n" + pattern + "\nother")).toThrow(SyntaxError);
    expect(() => toGitignore(["valid", pattern, "other"])).toThrow(SyntaxError);
  },
);

describe("toGlobFile", () => {
  it("accepts a string path and keeps the patterns relative to the file", async () => {
    expect(await toGlobFile("tests/fixtures/.gitignore")).toEqual(
      toGlob("out\nrelative-dir\n/public\n/.env"),
    );
  });
  it("reads one file without looking up any paths in its rules", async () => {
    expect(await toGlobFile(new URL("./fixtures/.gitignore", import.meta.url))).toEqual([
      "**/out",
      "**/out/**",
      "**/relative-dir",
      "**/relative-dir/**",
      "public",
      "public/**",
      ".env",
      ".env/**",
    ]);
  });

  it("propagates read errors", async () => {
    await expect(toGlobFile("tests/fixtures/missing")).rejects.toMatchObject({ code: "ENOENT" });
  });
});
