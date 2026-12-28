import { describe, expect, it } from "vitest";

import {
  defaultFSAdapter,
  globify,
  globifyFile,
  globifyPattern,
  globifyRaw,
  isNegated,
} from "../src";

it("globify joins converted patterns inside braces", async () => {
  expect(await globify("/public\nout/")).toBe("{public,out/**}");
});

it("globifyRaw skips empty lines and comments and preserves rule order", async () => {
  const rules = "# output\r\n\r\nout/\r\n!out/keep\r\n";
  expect(await globifyRaw(rules)).toEqual(["out/**", "!out/keep"]);
  expect(globify.raw).toBe(globifyRaw);
});

it("globifyFile reads the supplied path through the adapter", async () => {
  const fs = {
    ...defaultFSAdapter,
    read(path: string) {
      expect(path).toBe("nested/.gitignore");
      return Promise.resolve("/public\n/.env");
    },
  };
  expect(await globifyFile("nested/.gitignore", { fs })).toBe("{public,.env}");
});

it.each([
  ["/public", "public"],
  ["out/", "out/**"],
  ["!keep", "!keep"],
])("globifyPattern converts %s to %s", async (pattern, expected) => {
  expect(await globifyPattern(pattern)).toBe(expected);
});

describe("isNegated", () => {
  const tests: [string, boolean][] = [
    ["!foo", true],
    ["foo", false],
    ["!foo/**", true],
    ["foo/**", false],
    ["!foo/**/bar", true],
    ["foo/**/bar", false],
  ];

  for (const [pattern, expected] of tests) {
    it(`${pattern} should be ${expected}`, () => {
      expect(isNegated(pattern)).toBe(expected);
    });
  }
});
