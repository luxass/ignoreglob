import { readFile } from "node:fs/promises";

import { toGlob } from "./index";

/** Read one UTF-8 ignore file. Patterns stay relative to its directory. */
export async function toGlobFile(path: string | URL): Promise<string[]> {
  return toGlob(await readFile(path, "utf8"));
}
