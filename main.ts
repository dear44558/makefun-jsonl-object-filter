// JSONL object filter: keep only lines that are JSON objects.
//
// Reads the single file in /input (<id>.in), writes /output/<id>.out.
// MAKEFUN_INPUT_DIR / MAKEFUN_OUTPUT_DIR override the folders locally.
//
// A line ends at LF and nowhere else, so the file is split on the LF
// byte and a CR stays part of its line. Each line's text goes to
// JSON.parse, which accepts exactly the RFC 8259 grammar; the line
// passes when the value is an object (not null, not an array).
// Passing lines are written as their original bytes plus one LF:
// never reformatted, reordered or re-escaped. A file with no passing
// line, including an empty file, still gets an (empty) answer file.
import { readdirSync, readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { join } from "node:path";

const inDir = process.env.MAKEFUN_INPUT_DIR || "/input";
const outDir = process.env.MAKEFUN_OUTPUT_DIR || "/output";
const name = readdirSync(inDir).find((n) => n.endsWith(".in")) || readdirSync(inDir)[0];
const data = readFileSync(join(inDir, name));

const kept = [];
let start = 0;
for (let i = 0; i <= data.length; i++) {
  if (i < data.length && data[i] !== 0x0a) continue;
  if (i === data.length && start === data.length) break; // trailing LF: no extra line
  const line = data.subarray(start, i);
  start = i + 1;
  let value;
  try {
    value = JSON.parse(line.toString("utf8"));
  } catch {
    continue; // malformed JSON, blank line, or whitespace only
  }
  if (value !== null && typeof value === "object" && !Array.isArray(value)) {
    kept.push(line, Buffer.from("\n"));
  }
}

mkdirSync(outDir, { recursive: true });
writeFileSync(join(outDir, name.replace(/\.in$/, "") + ".out"), Buffer.concat(kept));
