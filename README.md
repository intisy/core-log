# core-log

Shared logging + config loading for intisy's OpenCode / Claude Code plugins. One
implementation of app-config-dir detection, `config/<name>.json` loading, and a
`writeLog` that honours the `logging` toggle and writes to
`<configDir>/logs/YYYY-MM-DD/<name>-HH-MM-SS.log`.

Used as a git submodule (`core-*` rule) and imported as **source**, so esbuild
bundles it into each plugin — there is no separate build/dist to go stale.

## Usage

```ts
import { createLogger } from "../core-log/src/index.js";

const { writeLog, getConfig, getAppConfigDir } = createLogger("my-plugin");
writeLog("started");                 // -> logs/<date>/my-plugin-<time>.log
const cfg = getConfig();             // config/my-plugin.json (or fallback)
```

Or the individual helpers: `getAppConfigDir()`, `loadConfig(name)`,
`isLoggingEnabled(name)`, `makeWriteLog(name)`.

## License

MIT
