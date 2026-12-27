import { readFile, stat } from "node:fs/promises";
import { cwd } from "node:process";

export interface StatResult {
  isFile: boolean;
  isDirectory: boolean;
}

export interface FSAdapter {
  read: (path: string) => Promise<string>;
  stat: (path: string) => Promise<StatResult>;
}

export const defaultFSAdapter: FSAdapter = {
  read: (path: string) => readFile(path, "utf8"),
  stat: async (path: string) => {
    const result = await stat(path);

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
  fs: FSAdapter;

  /**
   * Reserved. Conversion does not yet support absolute paths.
   */
  absolute?: boolean;

  /**
   * Reserved. Conversion does not yet resolve relative paths.
   * @default process.cwd()
   */
  cwd?: string;
}

// SPEC https://git-scm.com/docs/gitignore#_pattern_format

/**
 * Globify a .gitignore string
 * @param {string} gitignore The contents of a .gitignore file
 * @param {GlobifyOptions} options The options to use
 * @returns {Promise<string>} The globified contents of the .gitignore file
 */
export async function globify(
  gitignore: string,
  options: GlobifyOptions = DEFAULT_OPTIONS,
): Promise<string> {
  const result = await globifyRaw(gitignore, options);
  return `{${result.join(",")}}`;
}

/**
 * Globify a .gitignore string
 * @param {string} gitignore The contents of a .gitignore file
 * @param {GlobifyOptions} options The options to use
 * @returns {Promise<string[]>} A list of globified paths
 */
export function globifyRaw(
  gitignore: string,
  options: GlobifyOptions = DEFAULT_OPTIONS,
): Promise<string[]> {
  const lines = gitignore.split(/\r?\n/u).filter((line) => line !== "" && !line.startsWith("#"));
  return Promise.all(lines.map((line) => globifyPattern(line, options)));
}

globify.raw = globifyRaw;

/**
 * Globify a single pattern
 * @param {string} pattern The pattern to globify
 * @param {GlobifyOptions} _options Reserved for path resolution
 * @returns {Promise<string>} The globified pattern
 */
export function globifyPattern(
  pattern: string,
  _options: GlobifyOptions = DEFAULT_OPTIONS,
): Promise<string> {
  if (isNegated(pattern)) {
    return Promise.resolve(pattern);
  }

  if (pattern.at(-1) === "/") {
    return Promise.resolve(`${pattern}**`);
  }

  if (pattern[0] === "/") {
    return Promise.resolve(pattern.slice(1));
  }

  // Bare names and unanchored wildcards are not supported yet.
  return Promise.resolve("");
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
 * @param {string} gitignorePath The path to the .gitignore file
 * @param {GlobifyOptions} options The options to use
 * @returns {Promise<string>} The globified contents of the .gitignore file
 */
export async function globifyFile(
  gitignorePath: string,
  options: GlobifyOptions = DEFAULT_OPTIONS,
): Promise<string> {
  const contents = await (options ?? DEFAULT_OPTIONS).fs.read(gitignorePath);
  return globify(contents, options);
}
