import {
  readFile
} from "node:fs/promises";
import type { FSAdapter } from "./types";

const defaultFSAdapter: FSAdapter = {
  read: async (path: string) => {
    return readFile(path, "utf8");
  }
};

// SPEC https://git-scm.com/docs/gitignore#_pattern_format

/**
 * Globify a .gitignore string
 * @param {string[]} gitignore The contents of a .gitignore file
 * @param {FSAdapter} fs The file system adapter to use
 * @returns {Promise<string>} The globified contents of the .gitignore file
 */
export async function globify(gitignore: string, fs: FSAdapter): Promise<string> {
  const result = await globifyRaw(gitignore, fs);
  return `{${result.join(",")}}`;
}


/**
 * Globify a .gitignore string
 * @param {string} gitignore gitignore file contents
 * @param {FSAdapter} fs The file system adapter to use
 * @returns {Promise<string[]>} A list of globified paths
 */
async function globifyRaw(gitignore: string, fs: FSAdapter): Promise<string[]> {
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
  return globify(contents, fs);
}

