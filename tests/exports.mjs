import assert from "node:assert/strict";
import { createRequire } from "node:module";

import * as esm from "ignoreglob";

/** @type {(id: "ignoreglob") => typeof esm} */
const require = createRequire(import.meta.url);
const cjs = require("ignoreglob");

for (const api of [esm, cjs]) {
  assert.equal(await api.globify("/public\nout/"), "{public,out/**}");
  assert.equal(api.globify.raw, api.globifyRaw);
}
