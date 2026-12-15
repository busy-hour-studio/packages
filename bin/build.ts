import { $ } from "bun";

type PackagePath = `packages/${string & {}}` | `tools/${string & {}}`;

function logBuild(dir: string | string[]): void {
  const dirs = (Array.isArray(dir) ? dir : [dir]).map((entry) =>
    entry.replace("packages/", "").replace("tools/", "")
  );

  if (dirs.length === 1) {
    console.log(`\x1b[33mBuilding ${dirs[0] ?? ""}...\x1b[0m`);
    return;
  }

  console.log(`\x1b[33mBuilding {${dirs.join(", ")}}...\x1b[0m`);
}

async function build(
  path: string,
  retryCount: number = 0,
  maxRetryCount: number = 3
): Promise<void> {
  try {
    await $`cd ${path} && bun run build`.quiet();
  } catch (err) {
    await Bun.sleep(1000);

    if (retryCount < maxRetryCount) {
      return build(path, retryCount + 1, maxRetryCount);
    }

    throw err;
  }
}

async function buildAll(
  dirs: PackagePath[],
  mode: "series" | "parallel",
  context: string
): Promise<void> {
  console.log(`\x1b[34mBuilding ${context}...\x1b[0m\n`);

  logBuild(dirs);

  if (mode === "series") {
    for (const dir of dirs) {
      await build(dir);
    }
  } else {
    await Promise.all(dirs.map((dir) => build(dir)));
  }

  console.log(
    `\x1b[32m\n${context.charAt(0).toUpperCase() + context.slice(1)} built.\x1b[0m\n`
  );
}

await buildAll(["tools/build"], "series", "tools");
await buildAll(["packages/client"], "parallel", "tier 1");
await buildAll(
  [
    "packages/calls",
    "packages/chats",
    "packages/feeds",
    "packages/notifications",
    "packages/users",
  ],
  "parallel",
  "tier 2"
);
