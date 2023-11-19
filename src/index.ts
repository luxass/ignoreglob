import {
  readFile,
  stat,
  // statfs,
} from "node:fs/promises";
import { cwd } from "node:process";

export interface StatResult {
  isFile: boolean
  isDirectory: boolean
}

export interface FSAdapter {
  read: (path: string) => Promise<string>
  stat: (path: string) => Promise<StatResult>
}

export const defaultFSAdapter: FSAdapter = {
  read: async (path: string) => {
    return readFile(path, "utf8");
  },
  stat: async (path: string) => {
    const result = await stat(path);
    // const result2 = await statfs(path);

    return {
      isFile: result.isFile(),
      isDirectory: result.isDirectory(),
    };
  },
};

const DEFAULT_OPTIONS: GlobifyOptions = {
  fs: defaultFSAdapter,
  absolute: false,
  cwd: cwd(),
};

export interface GlobifyOptions {
  /**
   * The fs adapter to use
   * @default Adapter using node:fs/promises
   */
  fs: FSAdapter

  /**
   * Whether to make the glob absolute
   */
  absolute?: boolean

  /**
   * Current working directory
   * @default process.cwd()
   */
  cwd?: string
}

// SPEC https://git-scm.com/docs/gitignore#_pattern_format

/**
 * Globify a .gitignore string
 * @param {string[]} gitignore The contents of a .gitignore file
 * @param {GlobifyOptions} options The options to use
 * @returns {string} The globified contents of the .gitignore file
 */
export async function globify(gitignore: string, options: GlobifyOptions = DEFAULT_OPTIONS): Promise<string> {
  if (!options) options = DEFAULT_OPTIONS;

  const result = await globifyRaw(gitignore, options);
  return `{${result.join(",")}}`;
}

/**
 * Globify a .gitignore string
 * @param {string[]} gitignore The contents of a .gitignore file
 * @param {GlobifyOptions} options The options to use
 * @returns {Promise<string[]>} A list of globified paths
 */
export async function globifyRaw(gitignore: string, options: GlobifyOptions = DEFAULT_OPTIONS): Promise<string[]> {
  if (!options) options = DEFAULT_OPTIONS;

  const lines = gitignore.split(/\r?\n/)
    .filter((line) => line && !line.startsWith("#"));
  return await Promise.all(lines.map(async (line) => globifyPattern(line, options)));
}

globify.raw = globifyRaw;

/**
 * Globify a single pattern
 * @param {string} pattern The pattern to globify
 * @param {GlobifyOptions} options The options to use
 * @returns {Promise<string>} The globified pattern
 */
export async function globifyPattern(pattern: string, options: GlobifyOptions = DEFAULT_OPTIONS): Promise<string> {
  if (!options) options = DEFAULT_OPTIONS;

  if (pattern === "") {
    return "";
  }

  // negated
  if (pattern[0] === "!") {
    return pattern;
  }

  if (pattern.at(-1) === "/") {
    return `${pattern}**`;
  }

  if (pattern[0] === "/") {
    return pattern.slice(1);
  }

  // TODO: Implement rest

  return "";
}

/**
 * Check if a pattern is negated
 * @param {string} pattern The pattern to check
 * @returns {boolean} Whether the pattern is negated
 */
export function isNegated(pattern: string): boolean {
  return pattern.startsWith("!");
}

/**
 * Globify a .gitignore file
 * @param {string[]} gitignorePath The path to the .gitignore file
 * @param {GlobifyOptions} options The options to use
 * @returns {Promise<string>} The globified contents of the .gitignore file
 */
export async function globifyFile(gitignorePath: string, options: GlobifyOptions = DEFAULT_OPTIONS): Promise<string> {
  if (!options) options = DEFAULT_OPTIONS;
  const contents = await options?.fs.read(gitignorePath);
  return globify(contents, options);
}
