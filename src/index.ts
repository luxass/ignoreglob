import {
  readFile,
  stat,
  statfs
} from "node:fs/promises";

export interface StatResult {
  isFile: boolean
  isDirectory: boolean
}

export interface FSAdapter {
  read: (path: string) => Promise<string>
  stat: (path: string) => Promise<StatResult>
}


const defaultFSAdapter: FSAdapter = {
  read: async (path: string) => {
    return readFile(path, "utf8");
  },
  stat: async (path: string) => {
    const result = await stat(path);
    const result2 = await statfs(path);

    return {
      isFile: result.isFile(),
      isDirectory: result.isDirectory()
    };
  }
};

// SPEC https://git-scm.com/docs/gitignore#_pattern_format

/**
 * Globify a .gitignore string
 * @param {string[]} gitignore The contents of a .gitignore file
 * @param {FSAdapter} fs The file system adapter to use
 * @returns {Promise<string>} The globified contents of the .gitignore file
 */
export async function globify(gitignore: string, fs: FSAdapter = defaultFSAdapter): Promise<string> {
  const result = await globifyRaw(gitignore, fs);
  return `{${result.join(",")}}`;
}


/**
 * Globify a .gitignore string
 * @param {string} gitignore gitignore file contents
 * @param {FSAdapter} fs The file system adapter to use
 * @returns {Promise<string[]>} A list of globified paths
 */
async function globifyRaw(gitignore: string, fs: FSAdapter = defaultFSAdapter): Promise<string[]> {
  const lines = gitignore.split(/\r?\n/)
    .filter(line => line && !line.startsWith("#"));
  return [];
}

globify.raw = globifyRaw;

/**
 * Globify a .gitignore file
 * @param {string[]} gitignorePath The path to a .gitignore file
 * @param {FSAdapter} fs The file system adapter to use
 * @returns {Promise<string>} The globified contents of the .gitignore file
 */
export async function globifyFile(gitignorePath: string, fs: FSAdapter = defaultFSAdapter): Promise<string> {
  const contents = await fs.read(gitignorePath);
  return globify(contents, fs);
}

globifyRaw(`
# AAAA
\# AKAKAK
node_modules
`);
