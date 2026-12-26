// Sunday stride ledger for the Boost round posted on 27 December 2026.
// Reads today's hand-in list, rejects repeats or backwards ids, then
// summarises the hourly strides with a span, a mean stride and a seal.
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const here = process.env.MAKEFUN_BOT_DIR ?? ".";
const parsed: unknown = JSON.parse(readFileSync(join(here, "POSTS.json"), "utf8"));
if (typeof parsed !== "object" || parsed === null || !("posts" in parsed)) {
  throw new Error("POSTS.json needs a posts field");
}
const urls = (parsed as { posts: unknown }).posts;
if (!Array.isArray(urls)) throw new Error("posts must be a list");
if (urls.length > 4) throw new Error("a Sunday round holds four posts at most");

const ids: bigint[] = [];
for (const url of urls) {
  if (typeof url !== "string") throw new Error("every post must be a URL string");
  const match = /^https:\/\/x\.com\/leo_thoomaz\/status\/([0-9]+)$/.exec(url);
  if (!match) throw new Error(`unexpected post URL: ${url}`);
  const id = BigInt(match[1]);
  if (ids.some((seen) => seen === id)) throw new Error(`repeated post id ${match[1]}`);
  if (ids.length > 0 && id < ids[ids.length - 1]) {
    throw new Error("post ids must run oldest to newest");
  }
  ids.push(id);
}

// Strides between the hourly quotes; span covers first to last.
const strides: bigint[] = [];
for (let i = 1; i < ids.length; i++) strides.push(ids[i] - ids[i - 1]);
const span = ids.length > 1 ? ids[ids.length - 1] - ids[0] : 0n;
const meanStride =
  strides.length > 0 ? strides.reduce((sum, s) => sum + s, 0n) / BigInt(strides.length) : 0n;

// Seal folds each id's tail digits in with the day, 27, as the seed so
// yesterday's list sealed today would read differently.
let seal = 27n;
for (const [index, id] of ids.entries()) {
  seal = (seal * 131n + (id % 999983n) + BigInt(index + 1) * 17n) % 1000000007n;
}

const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? join(here, "out");
mkdirSync(outDir, { recursive: true });
const report = [
  "boost-x-daily-20261226-2000 / Sunday 2026-12-27",
  `count ${ids.length}`,
  `strides ${strides.map((s) => s.toString()).join(",")}`,
  `span ${span.toString()}`,
  `mean-stride ${meanStride.toString()}`,
  `seal ${seal.toString()}`,
  ...(urls as string[]).map((url, i) => `post-${i + 1} ${url}`),
  "",
].join("\n");
writeFileSync(join(outDir, "sunday.txt"), report);
console.log(
  `Sunday stride ledger: ${ids.length} post(s), span ${span.toString()}, mean stride ${meanStride.toString()}, seal ${seal.toString()}`,
);
