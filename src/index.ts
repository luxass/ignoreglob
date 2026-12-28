function unsupported(pattern: string): never {
  throw new SyntaxError(`Unsupported pattern: ${JSON.stringify(pattern)}`);
}

// Both formats use slash-separated paths. Only a whole segment can be a globstar.
function validatePath(path: string): void {
  if (/[\0\r\n\\[\]{}()]/u.test(path) || path.endsWith(" ")) {
    unsupported(path);
  }
  let previousGlobstar = false;
  for (const segment of path.split("/")) {
    if (
      segment === "" ||
      segment === "." ||
      segment === ".." ||
      (segment.includes("**") && (segment !== "**" || previousGlobstar))
    ) {
      unsupported(path);
    }
    previousGlobstar = segment === "**";
  }
}

function gitignoreRule(line: string): string[] {
  if (line === "" || line.startsWith("#")) return [];
  const prefix = line.startsWith("!") ? "!" : "";
  const body = line.slice(prefix.length);
  const directory = body.endsWith("/");
  const pattern = directory ? body.slice(0, -1) : body;
  const anchored = pattern.includes("/");
  const path = pattern.replace(/^\//u, "").replace(/^\\([!#])/u, "$1");
  validatePath(path);

  // A basename can occur at any depth. A slash inside the rule anchors it
  // to the ignore file's directory, even without a leading slash.
  const relative = anchored || path === "**" ? path : `**/${path}`;
  const glob = prefix + relative.replace(/^([!#])/u, "\\$1");
  if (path === "**" || path.endsWith("/**")) {
    if (directory) unsupported(line);
    // Keep Git's "dir/**" distinct from "dir/": the former allows a
    // later rule to re-include a direct child without unignoring dir.
    return path === "**" ? [glob] : [`${glob}/*`];
  }
  // Match files inside a directory without assuming that it exists today.
  return directory ? [`${glob}/**`] : [glob, `${glob}/**`];
}

/** Convert one .gitignore file's text to ordered, relative file globs. */
export function toGlob(contents: string): string[] {
  return contents
    .replace(/^\uFEFF/u, "")
    .split(/\r?\n/u)
    .flatMap((line) => {
      let end = line.length;
      while (line[end - 1] === " ") end--;
      return gitignoreRule(line.slice(0, end));
    });
}

function gitignorePath(path: string): string {
  if (path === "**") return path;
  if (path.startsWith("**/") && !path.slice(3).includes("/")) {
    return path.slice(3).replace(/^([!#])/u, "\\$1");
  }
  return `/${path}`;
}

/** Convert relative exclusion globs to Git rules. A matched directory excludes its subtree. */
export function toGitignore(globs: string | readonly string[]): string[] {
  const patterns = typeof globs === "string" ? [globs] : globs;
  const rules: string[] = [];
  for (let index = 0; index < patterns.length; index++) {
    const glob = patterns[index];
    const prefix = glob.startsWith("!") ? "!" : "";
    const body = glob.slice(prefix.length);
    if (body.startsWith("!")) unsupported(glob);
    const path = body.replace(/^\\([!#])/u, "$1");
    validatePath(path);

    // Fold only adjacent pairs with the same polarity. Moving a rule across
    // an exception would change which rule takes precedence.
    if (!path.endsWith("/**") && path !== "**" && patterns[index + 1] === `${glob}/**`) {
      index++;
      rules.push(prefix + gitignorePath(path));
    } else if (path.endsWith("/**/*")) {
      rules.push(prefix + gitignorePath(path.slice(0, -2)));
    } else if (path.endsWith("/**")) {
      rules.push(`${prefix}${gitignorePath(path.slice(0, -3))}/`);
    } else {
      rules.push(prefix + gitignorePath(path));
    }
  }
  return rules;
}
