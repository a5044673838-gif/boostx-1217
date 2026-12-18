// boostx-1217: validate POSTS.json and copy it to the output directory.
// Node 22, standard library only, no network access.
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { join } from "node:path";

const botDir = process.env.MAKEFUN_BOT_DIR ?? "/bot";
const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? "/output";
const src = join(botDir, "POSTS.json");

function fail(message: string): never {
  console.error(`error: ${message}`);
  process.exit(1);
}

let raw: Buffer;
try {
  raw = readFileSync(src);
} catch {
  fail(`cannot read ${src}`);
}

let data: unknown;
try {
  data = JSON.parse(raw.toString("utf8"));
} catch {
  fail("POSTS.json is not valid JSON");
}

const posts = (data as { posts?: unknown }).posts;
if (!Array.isArray(posts)) fail("POSTS.json must contain a posts array");
if (posts.length < 1 || posts.length > 4) {
  fail(`posts must contain 1-4 URLs, got ${posts.length}`);
}

const pattern = /^https:\/\/x\.com\/[A-Za-z0-9_]+\/status\/\d+$/;
const seen = new Set<string>();
for (const post of posts) {
  if (typeof post !== "string" || !pattern.test(post)) {
    fail(`invalid post URL (want https://x.com/<handle>/status/<id>): ${String(post)}`);
  }
  if (seen.has(post)) fail(`duplicate post URL: ${post}`);
  seen.add(post);
}

mkdirSync(outDir, { recursive: true });
writeFileSync(join(outDir, "POSTS.json"), raw);

console.log(`validated ${posts.length} post(s):`);
for (const post of posts) console.log(`  ${post}`);
console.log(`copied POSTS.json to ${join(outDir, "POSTS.json")}`);
