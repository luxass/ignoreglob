import type { FSAdapter } from "./types";

/**
 * Globify a .gitignore file
 * @param {string[]} gitignore The contents of a .gitignore file
 * @returns {Promise<string>} The globified contents of the .gitignore file
 */
export async function globify(gitignore: string): Promise<string> {
  const result = globifyRaw(gitignore);
  return `{${result.join(",")}}`;
}

/**
 *
 * @param gitignore
 */
function globifyRaw(gitignore: string): string[] {
  return [];
}
globify.raw = globifyRaw;

/**
 * Globify a .gitignore file
 * @param {string[]} gitignorePath The path to a .gitignore file
 * @param {FSAdapter} fs The file system adapter to use
 * @returns {Promise<string>} The globified contents of the .gitignore file
 */
export async function globifyFile(gitignorePath: string, fs: FSAdapter): Promise<string> {
  const contents = await fs.read(gitignorePath);
  return globify(contents);
}

