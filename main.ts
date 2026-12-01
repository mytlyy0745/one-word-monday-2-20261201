// One Word Monday — entry writer.
//
// Reads the single chosen word from entry.txt next to this script, checks
// it against the competition gate (exactly one word, 1-16 characters, not
// blank), and writes it to $MAKEFUN_OUTPUT_DIR/entry.txt (default /output).
// Node 22, standard library only, fully deterministic.

import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const MAX_CHARS = 16;

function fail(message: string): never {
  console.error(`error: ${message}`);
  process.exit(1);
}

// The word lives in entry.txt beside this script, so the program works no
// matter which directory it is launched from.
const scriptDir = dirname(fileURLToPath(import.meta.url));
const sourcePath = join(scriptDir, "entry.txt");

let raw: string;
try {
  raw = readFileSync(sourcePath, "utf8");
} catch {
  fail(`cannot read ${sourcePath}`);
}

const word = raw.trim();

// Gate: exactly one word — a single token with no whitespace inside it,
// and no control characters that could hide extra content.
if (word.length === 0) {
  fail("entry.txt is empty");
}
if (/\s/.test(word)) {
  fail(`entry must be exactly one word, got ${JSON.stringify(word)}`);
}
if (/[\u0000-\u001f\u007f]/.test(word)) {
  fail("entry must not contain control characters");
}
if (word.length > MAX_CHARS) {
  fail(`entry is ${word.length} characters, over the ${MAX_CHARS} limit`);
}
const wordBytes = Buffer.byteLength(word, "utf8");

// Destination: $MAKEFUN_OUTPUT_DIR, falling back to /output. An empty
// value for the variable is treated as unset rather than as a path.
const outputDir = process.env.MAKEFUN_OUTPUT_DIR?.trim() || "/output";
const outputPath = join(outputDir, "entry.txt");

mkdirSync(outputDir, { recursive: true });
writeFileSync(outputPath, word, "utf8");

// Read the file back and confirm it is byte-identical to what we wrote,
// comparing raw bytes rather than decoded strings so no encoding
// difference can slip through.
const writtenBack = readFileSync(outputPath);
if (!writtenBack.equals(Buffer.from(word, "utf8"))) {
  fail(`verification failed: ${outputPath} does not match entry.txt`);
}

console.log(
  `wrote ${JSON.stringify(word)} (${word.length} chars, ${wordBytes} bytes) to ${outputPath}`,
);
