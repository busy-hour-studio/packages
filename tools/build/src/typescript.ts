import { createRequire } from "node:module";
import { dirname, resolve } from "node:path";
import { pathToFileURL } from "node:url";

const require = createRequire(import.meta.url);

let cachedTscBinary: string | undefined;
let cachedTsNativeModuleUrl: string | undefined;

function resolveTsPackage(): string {
  try {
    return require.resolve("@typescript/native/package.json");
  } catch {
    return require.resolve("typescript/package.json");
  }
}

/** Path to the TS 7 `tsc` binary (falls back to `typescript` if absent). */
export function getTscBinary(): string {
  if (!cachedTscBinary) {
    const tscPkg = resolveTsPackage();
    const pkg = require(tscPkg) as { bin: { tsc: string } };
    cachedTscBinary = resolve(dirname(tscPkg), pkg.bin.tsc);
  }
  return cachedTscBinary;
}

/** `file://` URL of the TS 7 module, for rolldown-plugin-dts's `tsgo`. */
export function getTsNativeModuleUrl(): string {
  if (!cachedTsNativeModuleUrl) {
    let entry: string;
    try {
      entry = require.resolve("@typescript/native");
    } catch {
      entry = require.resolve("typescript");
    }
    cachedTsNativeModuleUrl = pathToFileURL(entry).href;
  }
  return cachedTsNativeModuleUrl;
}
