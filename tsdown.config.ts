import { defineConfig } from "tsdown";

export default defineConfig({
  entry: ["./src/index.ts"],
  format: ["esm", "cjs"],
  target: "node20",
  fixedExtension: true,
  clean: true,
  dts: true,
});
