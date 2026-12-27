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
    ["!**/keep.log", "!keep.log"],
    ["src/**/out?", "/src/**/out?"],
    ["**/#file", "\\#file"],
    ["**/!file", "\\!file"],
    ["**", "**"],
  ])("converts %s", (glob, expected) => {
    expect(toGitignore(glob)).toEqual([expected]);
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

describe("toGlobFile", () => {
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
