import { type InlineConfig, build as tsdown } from "tsdown";
import { getTsNativeModuleUrl } from "./typescript";

export async function build(
  source: string,
  outDir: string = "dist",
  options: Pick<InlineConfig, "hash"> = {}
): Promise<void> {
  await tsdown({
    cwd: source,
    entry: ["src/**/*.ts", "!src/**/*.d.ts", "!src/**/*.test.ts"],
    outDir,
    format: ["esm"],
    fixedExtension: false,
    deps: { neverBundle: ["bun"] },
    clean: false,
    hash: options.hash,
    dts: {
      dtsOnly: true,
      tsgo: {
        moduleUrl: getTsNativeModuleUrl(),
      },
    },
  });
}
