# ignoreglob


## Install
```bash
pnpm install ignoreglob
```

## Usage

```ts
import {
  globify,
  globifyFile,
} from "ignoreglob";

const glob = globify("node_modules");


const globFile = globifyFile(".gitignore");

```
