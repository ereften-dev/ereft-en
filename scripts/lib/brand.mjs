import fs from "node:fs";
import path from "node:path";
import { ROOT, readJson } from "./env.mjs";

/**
 * Resolves paths and config for either the default brand ("ereft-en") or any
 * additional brand living under brands/<slug>/.
 * Default "ereft-en" keeps its original root config/ and state/ paths untouched.
 */
export function resolveBrand(rawSlug = "") {
  const slug = String(rawSlug || process.env.BRAND || "ereft-en").trim() || "ereft-en";
  const isDefault = slug === "ereft-en";
  const baseDir = isDefault ? ROOT : path.join(ROOT, "brands", slug);

  if (!isDefault && !fs.existsSync(path.join(baseDir, "brand.json"))) {
    throw new Error(`Brand "${slug}" not found (missing ${path.relative(ROOT, path.join(baseDir, "brand.json"))}).`);
  }

  const brandFile = isDefault ? path.join(ROOT, "config", "brand.json") : path.join(baseDir, "brand.json");
  const sourcesFile = isDefault ? path.join(ROOT, "config", "sources.json") : path.join(baseDir, "sources.json");
  const routingFile = isDefault
    ? path.join(ROOT, "config", "postiz-routing.json")
    : path.join(baseDir, "postiz-routing.json");
  const stateDir = isDefault ? path.join(ROOT, "state") : path.join(baseDir, "state");
  const seenNewsFile = path.join(stateDir, "seen-news.json");
  const seenTopicsFile = path.join(stateDir, "seen-topics.json");
  const latestJobFile = isDefault
    ? path.join(ROOT, "outputs", ".latest-job")
    : path.join(ROOT, "outputs", `.latest-job-${slug}`);

  const brand = readJson(brandFile);
  return {
    slug,
    isDefault,
    baseDir,
    brandFile,
    sourcesFile,
    routingFile,
    stateDir,
    seenNewsFile,
    seenTopicsFile,
    latestJobFile,
    brand,
  };
}

export function getBrandArg(argv = process.argv) {
  const arg = argv.slice(2).find((a) => a.startsWith("--brand="));
  return arg ? arg.slice("--brand=".length).trim() : process.env.BRAND || "";
}
