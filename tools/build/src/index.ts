import { rm } from "node:fs/promises";
import { resolve } from "node:path";
import type { InlineConfig } from "tsdown";
import { build as buildCjs } from "./cjs";
import { build as buildEsm } from "./esm";
import { build as buildTypes } from "./types";
import { build as buildBundledTypes } from "./types-bundled";

export type BuildOptions = InlineConfig & {
  buildCjs?: boolean;
  buildEsm?: boolean;
  buildTypes?: boolean;
  bundleTypes?: boolean;
};

export async function build(
  source: string,
  options: BuildOptions = {}
): Promise<void> {
  const {
    buildCjs: cjs = false,
    buildEsm: esm = true,
    buildTypes: types = true,
    bundleTypes = false,
    ...tsdownOptions
  } = options;

  await rm(resolve(source, "dist"), { recursive: true, force: true });

  const builds: Promise<void>[] = [];

  if (cjs) {
    builds.push(buildCjs(source, tsdownOptions));
  }

  if (esm) {
    builds.push(buildEsm(source, tsdownOptions));
  }

  if (types) {
    builds.push(
      bundleTypes
        ? buildBundledTypes(source, undefined, { hash: tsdownOptions.hash })
        : buildTypes(source)
    );
  }

  await Promise.all(builds);
}

export { buildBundledTypes, buildCjs, buildEsm, buildTypes };
