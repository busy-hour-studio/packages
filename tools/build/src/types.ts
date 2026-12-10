import { rm, writeFile } from "node:fs/promises";
import { resolve } from "node:path";
import { getTscBinary } from "./typescript";

/**
 * Emits declarations into `dist` alongside the JS output using a temporary
 * tsconfig next to the package's own so `types` and `extends` resolve identically.
 */
export async function build(
  source: string,
  outDir: string = "dist"
): Promise<void> {
  const out = resolve(source, outDir);
  const tsconfig = resolve(source, "tsconfig.types.tmp.json");

  await writeFile(
    tsconfig,
    JSON.stringify({
      extends: "./tsconfig.json",
      include: ["./src/**/*.ts"],
      exclude: ["./src/**/*.d.ts", "./src/**/*.test.ts"],
      compilerOptions: {
        noEmit: false,
        declaration: true,
        emitDeclarationOnly: true,
        rootDir: "./src",
        outDir: out,
      },
    })
  );

  try {
    const proc = Bun.spawn([process.execPath, getTscBinary(), "-p", tsconfig], {
      cwd: source,
      stdout: "inherit",
      stderr: "inherit",
    });
    const code = await proc.exited;
    if (code !== 0) {
      throw new Error(`tsc -p ${tsconfig} exited with ${code}`);
    }
  } finally {
    await rm(tsconfig, { force: true });
  }
}
