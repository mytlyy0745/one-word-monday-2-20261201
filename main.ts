// One Word Monday — entry writer.
//
// The program takes the single word stored in entry.txt next to it,
// checks it against the competition's gate, and publishes it to
// $MAKEFUN_OUTPUT_DIR/entry.txt (or /output when that variable is
// unset). After writing it reads the file back and refuses to exit
// cleanly unless the published bytes match the word exactly, so a
// half-written output can never pass as a finished entry.
//
// Gate, from the competition kit: the file must hold exactly one
// word — one token, no spaces — of 1 to 16 characters, valid UTF-8,
// and not only whitespace. Anything else is rejected with a message
// on stderr and a non-zero exit code.

import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const HERE = dirname(fileURLToPath(import.meta.url));
const SOURCE_FILE = join(HERE, "entry.txt");

const MIN_LENGTH = 1;
const MAX_LENGTH = 16;

function fail(message: string): never {
  console.error(`one-word-monday: ${message}`);
  process.exit(1);
}

function loadWord(): string {
  let raw: string;
  try {
    raw = readFileSync(SOURCE_FILE, "utf8");
  } catch (error) {
    fail(`cannot read ${SOURCE_FILE}: ${(error as Error).message}`);
  }
  // Tolerate one trailing newline in the source file; the word
  // itself is the line, not the line ending.
  if (raw!.endsWith("\n")) raw = raw!.slice(0, -1);
  if (raw!.endsWith("\r")) raw = raw!.slice(0, -1);
  return raw!;
}

function checkWord(word: string): void {
  const chars = [...word];
  if (chars.length < MIN_LENGTH || chars.length > MAX_LENGTH) {
    fail(
      `word must be ${MIN_LENGTH}-${MAX_LENGTH} characters, got ${chars.length}`,
    );
  }
  if (word.trim().length === 0) {
    fail("word must not be only whitespace");
  }
  if (/\s/.test(word)) {
    fail("word must be a single token with no whitespace in it");
  }
  for (const ch of chars) {
    if (ch.codePointAt(0)! < 0x20 || ch === "\u007f") {
      fail("word must not contain control characters");
    }
  }
}

function publishWord(word: string): void {
  // An empty MAKEFUN_OUTPUT_DIR is treated as unset rather than as
  // a path, so `MAKEFUN_OUTPUT_DIR= node main.ts` still publishes
  // to /output instead of failing on an empty directory name.
  const outDir = (process.env.MAKEFUN_OUTPUT_DIR ?? "").trim() || "/output";
  mkdirSync(outDir, { recursive: true });
  const target = join(outDir, "entry.txt");
  writeFileSync(target, word, "utf8");
  const roundTrip = readFileSync(target, "utf8");
  if (roundTrip !== word) {
    fail("published output does not match the word; refusing to continue");
  }
  const bytes = Buffer.byteLength(word, "utf8");
  console.log(
    `wrote ${JSON.stringify(word)} (${[...word].length} chars, ${bytes} bytes) to ${target}`,
  );
}

const word = loadWord();
checkWord(word);
publishWord(word);
