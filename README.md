# env-gaps

[![CI](https://github.com/ARECUSX0/env-gaps/actions/workflows/ci.yml/badge.svg)](https://github.com/ARECUSX0/env-gaps/actions/workflows/ci.yml)

Finds gaps between the env keys your code uses, your `.env.example` and your `.env`.

![env-gaps report in a terminal, listing missing and unused env keys](docs/demo.png)

## Why

It's easy to use a new env key in code and forget to add it to `.env.example`. The next person to run the project then gets a confusing error. env-gaps finds those keys and shows where they are used.

## Quick start

You need Node 20.12 or newer, and a `.env.example` file in the project you want to check.

```sh
npx env-gaps
npx env-gaps path/to/project
```

The first command checks the current folder.

## What it checks

| Check | Result | Exit code 1? |
| --- | --- | --- |
| Used in code, but missing from `.env.example` | Error | Yes |
| In `.env.example`, but not used in code | Warning | No |
| In `.env.example`, but missing from `.env` | Error | Yes |

If there is no `.env`, the last check is skipped. The exit code is also 1 if `.env.example` is missing or a flag is wrong.

## What it detects

**JavaScript and TypeScript** (`.js`, `.jsx`, `.ts`, `.tsx`, `.mjs`, `.cjs`, `.vue`, `.svelte`)

```js
process.env.KEY
process.env["KEY"]
const { KEY, OTHER: renamed } = process.env
import.meta.env.KEY
```

**Python** (`.py`)

```python
os.environ["KEY"]
os.environ.get("KEY")
os.environ.get("KEY", "default")
os.getenv("KEY")
os.getenv("KEY", "default")
```

Single and double quotes both work.

These are ignored:

- Common built-in keys: `NODE_ENV`, `MODE`, `DEV`, `PROD`, `BASE_URL` and `SSR`.
- These folders: `node_modules`, `.git`, `dist`, `build`, `coverage`, `.next`, `venv`, `.venv` and `__pycache__`.

## Flags

| Flag | What it does |
| --- | --- |
| `--json` | Prints the result as JSON, with the same exit codes |
| `--help` | Shows the help |
| `--version` | Shows the version |

Example of `npx env-gaps --json`:

```json
{
  "missingFromExample": ["DB_URL"],
  "unusedInExample": ["OLD_KEY"],
  "missingFromEnv": [],
  "envFileFound": false
}
```

## Use in CI

Save this as `.github/workflows/env-gaps.yml`:

```yaml
name: env-gaps

on:
  push:
    branches: [main]
  pull_request:

permissions:
  contents: read

jobs:
  env-gaps:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v7
      - uses: actions/setup-node@v7
        with:
          node-version: 24
      - run: npx --yes env-gaps
```

## Privacy

env-gaps reads `.env` on your computer. It prints only key names, never values, and sends nothing anywhere.

## Limitations

env-gaps searches your code with regular expressions, so it isn't perfect:

- It can't see dynamic keys, like `process.env[name]`.
- It counts keys inside comments.
- It misses `process.env?.KEY`.
- It misses `const { A } = import.meta.env`.
- It misses `import.meta.env["KEY"]`.
- It misses `getenv("KEY")` after `from os import getenv`.

## License

[MIT](LICENSE)
