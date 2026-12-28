# @luxass/ignoreglob

Convert between `.gitignore` rules and relative glob patterns. `@luxass/ignoreglob` returns patterns, not matching files. The converters are synchronous and never inspect the filesystem.

```ts
import { toGitignore, toGlob } from "@luxass/ignoreglob";

const globs = toGlob("dist/\n*.log\n!keep.log");
// ["**/dist/**", "**/*.log", "**/*.log/**", "!**/keep.log", "!**/keep.log/**"]

toGitignore(globs);
// ["dist/", "*.log", "!keep.log"]

toGitignore("**/node_modules/**");
// ["node_modules/"]
```

## Read an ignore file

```ts
import { toGlobFile } from "@luxass/ignoreglob/fs";

const globs = await toGlobFile("packages/api/.gitignore");
```

`toGlobFile(path)` accepts a path or a file URL. It reads one UTF-8 file with Node.js and passes its contents to `toGlob`. Use the ignore file's directory as the base for the returned patterns. The helper does not search parent directories, read nested ignore files, or check whether a path exists.

For a virtual filesystem, pass the text from your own reader to `toGlob`.

## Conversion rules

`toGlob(text)` accepts one rule or the contents of an ignore file. It skips blank lines and `#` comments. It handles LF, CRLF, a leading UTF-8 BOM, and unescaped trailing spaces.

A name without a trailing slash can match either a file or a directory. The converter emits one pattern for the name and another for files below it. A trailing slash limits the rule to directories, so only the second pattern is necessary.

| Git rule  | Globs for file paths    | Scope                                 |
| --------- | ----------------------- | ------------------------------------- |
| `dist`    | `**/dist`, `**/dist/**` | A file or directory at any depth      |
| `dist/`   | `**/dist/**`            | A directory at any depth              |
| `/dist`   | `dist`, `dist/**`       | A file or directory at the root       |
| `/dist/`  | `dist/**`               | A directory at the root               |
| `src/out` | `src/out`, `src/out/**` | A path relative to the ignore file    |
| `dist/**` | `dist/**/*`             | Contents of the root directory `dist` |

`toGitignore(globs)` accepts a single glob or an ordered array. It returns one Git rule per array entry, except that it combines adjacent pairs such as `dist` and `dist/**` into `/dist`. Use `.join("\n")` to get file contents. The result preserves rule order, not original spelling or comments.

## Supported glob syntax

There is no single glob dialect. These converters use the following conventions:

- Paths are relative and use `/` on every platform. `*.log` applies at the root. `**/*.log` applies at any depth.
- `*` matches zero or more characters within a path segment. `?` matches one. A whole `**` segment spans directory levels. Configure your matcher to include dotfiles.
- Globs describe exclusions. If a glob matches a directory, Git also excludes its descendants. A leading `!` marks an exception. Keep rules in order. Escape a literal leading `!` or `#` with a backslash.
- `dir/**` represents an excluded directory. `dir/**/*` represents its contents. Git can re-include `dir/keep` after `dir/**` in a Gitignore file, but not after `dir/`.

Both converters throw `SyntaxError` for unsupported syntax. This includes character classes, braces, extended globs, consecutive globstar segments, `.` or `..` segments, and escapes other than leading `\!` and `\#`. The glob input also rejects leading and trailing slashes.

**Conversion is not Git's matching algorithm.** A matcher that applies every exclusion before every exception can give different results. A matcher that only checks file paths cannot tell whether Git stopped at an excluded parent. For exact path filtering, use [ignore](https://github.com/kaelzhang/node-ignore) or Git itself.

## Migration from the prototype

Replace `globify`, `globify.raw`, `globifyRaw`, and `globifyPattern` with `toGlob`. The return value is an array, not a promise or a brace expression. Replace `globifyFile` with `toGlobFile` from `@luxass/ignoreglob/fs`. There is no filesystem adapter, `cwd`, `absolute` option, or `isNegated` helper.

## Development

Use Node.js 24 or 26, Git, and the pnpm version in `package.json`. The package targets Node.js 20 and later. The tests compare sample file paths with `git check-ignore --no-index` in a temporary repository.

```sh
pnpm install --frozen-lockfile
pnpm fmt:check
pnpm lint
pnpm typecheck
pnpm test
pnpm build
```
