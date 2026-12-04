// Loads TypeScript modules from src/ in node:test without a new dependency: each file is transpiled with the
// app's own `typescript` into a temporary folder, with its relative imports rewritten to the .mjs copies.
import ts from "typescript";
import { mkdtempSync, readFileSync, writeFileSync, existsSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, relative, resolve } from "node:path";
import { pathToFileURL, fileURLToPath } from "node:url";

const SRC = fileURLToPath(new URL("../src/", import.meta.url));
const out = mkdtempSync(join(tmpdir(), "musee-ts-"));
const done = new Map();

function build(file) {
  if (done.has(file)) return done.get(file);
  const target = join(out, relative(SRC, file).replace(/[\\/]/g, "__").replace(/\.tsx?$/, ".mjs"));
  done.set(file, target);
  let code = ts.transpileModule(readFileSync(file, "utf8"), {
    compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022, jsx: ts.JsxEmit.ReactJSX },
  }).outputText;
  code = code.replace(/from\s+["'](\.{1,2}\/[^"']+|@\/[^"']+)["']/g, (m, spec) => {
    const base = spec.startsWith("@/") ? join(SRC, spec.slice(2)) : resolve(dirname(file), spec);
    const found = [".ts", ".tsx", "/index.ts"].map((e) => base + e).find(existsSync) ?? (existsSync(base) ? base : null);
    if (!found) throw new Error(`ts-import: cannot resolve ${spec} from ${file}`);
    if (found.endsWith(".json")) return `from ${JSON.stringify(pathToFileURL(found).href)} with { type: "json" }`;
    return `from ${JSON.stringify(pathToFileURL(build(found)).href)}`;
  });
  writeFileSync(target, code);
  return target;
}

/** import a module of src/ by its path relative to src/, e.g. tsImport("lib/detective.ts") */
export const tsImport = (path) => import(pathToFileURL(build(join(SRC, path))).href);
