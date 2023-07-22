import { describe, expect, test } from "vitest";
import { isNegated } from "../src";

describe("globify", () => {

});

describe("globifyRaw", () => {

});

describe("globifyFile", () => {

});

describe("globifyPattern", () => {

});

describe("isNegated", () => {
  const tests: [string, boolean][] = [
    ["!foo", true],
    ["foo", false],
    ["!foo/**", true],
    ["foo/**", false],
    ["!foo/**/bar", true],
    ["foo/**/bar", false]
  ];

  for (const [pattern, expected] of tests) {
    test(`${pattern} should be ${expected}`, () => {
      expect(isNegated(pattern)).toBe(expected);
    });
  }
});
