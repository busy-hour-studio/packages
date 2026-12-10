import { type InlineConfig, build as tsdown } from "tsdown";

export async function build(
  source: string,
  options: InlineConfig = {}
): Promise<void> {
  await tsdown({
    cwd: source,
    entry: ["src/**/*.ts", "!src/**/*.d.ts", "!src/**/*.test.ts"],
    deps: { neverBundle: ["bun"] },
    format: ["cjs"],
    outDir: "dist/cjs",
    fixedExtension: false,
    minify: false,
    treeshake: true,
    sourcemap: false,
    clean: true,
    dts: false,
    ...options,
  });
}
