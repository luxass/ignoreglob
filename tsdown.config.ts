import { defineConfig } from "tsdown";

export default defineConfig({
  entry: ["./src/index.ts", "./src/fs.ts"],
  format: ["esm", "cjs"],
  target: "node20",
  fixedExtension: true,
  clean: true,
  dts: true,
});
