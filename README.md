# ignoreglob

`ignoreglob` is a prototype that converts `.gitignore` rules into glob patterns for other tools. It does not search for files or decide which paths Git ignores.

## Current behavior

After `pnpm build`, run this example from the repository root with `node --input-type=module`:

```js
import { globify, globifyRaw } from "ignoreglob";

const rules = "# output\n/public\nout/";
console.log(await globifyRaw(rules)); // ["public", "out/**"]
console.log(await globify(rules)); // "{public,out/**}"
```

`globifyFile(path)` reads one file and calls `globify`. You can supply a file system adapter through `options.fs`. `globify.raw` is an alias for `globifyRaw`.

The converter skips empty lines and lines that start with `#`. It handles LF and CRLF line endings. For each remaining line, `globifyPattern` applies the first matching rule:

| Input                              | Output      | Reason                                                      |
| ---------------------------------- | ----------- | ----------------------------------------------------------- |
| `!keep.log`                        | `!keep.log` | A leading `!` passes through unchanged.                     |
| `out/`                             | `out/**`    | A trailing `/` adds `**`.                                   |
| `/out/`                            | `/out/**`   | The trailing slash takes precedence over the leading slash. |
| `/public`                          | `public`    | The converter removes the leading `/`.                      |
| `node_modules`, `*.log`, `src/tmp` | `""`        | Other patterns return an empty string.                      |

**Do not rely on this output to exclude files.** For example, `await globify("node_modules")` returns `"{}"`. The converter does not handle escaped markers, trailing spaces, or paths relative to nested ignore files. The `cwd` and `absolute` options have no effect.

## Where this project fits

If you need to filter paths, use [ignore](https://github.com/kaelzhang/node-ignore). To find files while respecting `.gitignore`, use [globby](https://github.com/sindresorhus/globby) with `gitignore: true`.

Two projects already produce patterns:

- [globify-gitignore](https://github.com/aminya/globify-gitignore) accepts text or a file and returns a glob with an inclusion flag for each entry.
- [gitignore-to-glob](https://github.com/EE/gitignore-to-glob) converts a file for tools that use the `glob` package.

Before expanding `ignoreglob`, choose a tool that needs glob patterns and test whether these converters meet its needs. Start with an ordered list of rules rather than a single brace expression. For example, `*.log` followed by `!keep.log` makes an exception. Reversing the rules changes the result. A list of alternatives inside braces cannot express that order.

Use the [Git pattern rules](https://git-scm.com/docs/gitignore#_pattern_format) and `git check-ignore --no-index` to compare results on a fixture tree. Include nested directories, escaped characters, and exceptions inside excluded directories.

## Development

Use Node.js 24 or 26 and the pnpm version in `package.json`. The build targets Node.js 20 and later.

```sh
pnpm install --frozen-lockfile
pnpm fmt:check
pnpm lint
pnpm typecheck
pnpm test
pnpm build
pnpm test:exports
```
