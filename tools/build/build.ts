import { dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { build } from "./src/index";

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

await build(__dirname, {
  buildEsm: true,
  buildTypes: true,
});
