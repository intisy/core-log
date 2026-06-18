// @ts-nocheck
// Shared plugin logging for OpenCode + Claude Code plugins. One implementation
// of: app-config-dir detection, config loading (config/<name>.json preferred),
// and a writeLog that honours `logging` (default on) and writes to
// <configDir>/logs/YYYY-MM-DD/<name>-HH-MM-SS.log. Imported as source and bundled
// by each plugin (esbuild), so there is no separate build/dist to go stale.

import { appendFileSync, existsSync, mkdirSync, readFileSync } from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";

const START_TIME = new Date().toISOString().replace(/:/g, "-").split(".")[0];
const CONFIG_CACHE = new Map();

/**
 * Resolve the active app's config dir. Claude Code is detected via argv (the
 * launched plugin/hook/daemon path contains ".claude"); else OpenCode. Prefers
 * `~/.<app>` when present, falling back to the XDG `~/.config/<app>`.
 */
export function getAppConfigDir() {
  const home = homedir();
  const isClaude = process.argv.join(" ").includes("claude");
  const appName = isClaude ? "claude" : "opencode";
  const direct = join(home, `.${appName}`);
  const xdg = join(home, ".config", appName);
  return existsSync(direct) ? direct : xdg;
}

/**
 * Load `<configDir>/config/<name>.json` (preferred) or `<configDir>/<name>.json`
 * (fallback). Cached per name. Returns {} when absent or unreadable.
 */
export function loadConfig(name, configDir = getAppConfigDir()) {
  if (CONFIG_CACHE.has(name)) return CONFIG_CACHE.get(name);
  let loaded = {};
  try {
    const preferred = join(configDir, "config", `${name}.json`);
    const fallback = join(configDir, `${name}.json`);
    const file = existsSync(preferred) ? preferred : existsSync(fallback) ? fallback : null;
    if (file) loaded = JSON.parse(readFileSync(file, "utf-8")) || {};
  } catch {
    loaded = {};
  }
  CONFIG_CACHE.set(name, loaded);
  return loaded;
}

export function isLoggingEnabled(name) {
  return loadConfig(name).logging !== false;
}

/**
 * Build a writeLog(message, isError?) bound to a plugin name. Never throws;
 * errors are mirrored to stderr. stdout is never used (Claude parses hook stdout).
 */
export function makeWriteLog(name) {
  return function writeLog(message, isError = false) {
    try {
      if (isLoggingEnabled(name)) {
        const date = new Date();
        const logsDir = join(getAppConfigDir(), "logs", date.toISOString().split("T")[0]);
        if (!existsSync(logsDir)) mkdirSync(logsDir, { recursive: true });
        const logFile = join(logsDir, `${name}-${START_TIME}.log`);
        const prefix = isError ? "[ERROR]" : "[INFO]";
        appendFileSync(logFile, `[${date.toISOString()}] ${prefix} ${message}\n`);
      }
    } catch {
      /* never crash on log failure */
    }
    if (isError) console.error(message);
  };
}

/**
 * Convenience bundle for a plugin: config accessors + a bound writeLog.
 */
export function createLogger(name) {
  return {
    name,
    getAppConfigDir,
    getConfig: (configDir) => loadConfig(name, configDir),
    isLoggingEnabled: () => isLoggingEnabled(name),
    writeLog: makeWriteLog(name),
  };
}
