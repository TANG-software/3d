#!/usr/bin/env node
/**
 * build.js — turns src/*.js into the single index.html that people actually open.
 *
 * Why a build at all: the model has to work when someone double-clicks the file
 * (no server, no module imports, no CDN), but six agents cannot all edit one 38 KB
 * HTML file without colliding. So the sources are plain scripts in src/, each owned by
 * one agent, and this script concatenates them in filename order into one <script>.
 *
 *   node build.js          rebuild index.html
 *   node build.js --check  verify index.html is up to date (exit 1 if not)
 *
 * Rules for src files:
 *   * they share ONE function scope, exactly as if they were written in one file
 *   * order is filename order, so 10-* runs before 20-* — keep the numeric prefixes
 *   * a file must not redeclare a const/let another file already declared
 */
const fs = require("fs");
const path = require("path");

const root = __dirname;
const srcDir = path.join(root, "src");
const shellPath = path.join(root, "shell.html");
const outPath = path.join(root, "index.html");
const PLACEHOLDER = "<!--BUNDLE-->";

const files = fs.readdirSync(srcDir).filter((f) => f.endsWith(".js")).sort();
if (files.length === 0) {
  console.error("build: no sources in src/");
  process.exit(1);
}

const parts = files.map((f) => {
  const code = fs.readFileSync(path.join(srcDir, f), "utf8").replace(/\s+$/, "");
  return "/* ==== src/" + f + " ==== */\n" + code;
});

// shell.html already carries the <script> tags, so the bundle is code only
const bundle = [
  '"use strict";',
  "(function () {",
  parts.join("\n\n"),
  "})();",
].join("\n");

const shell = fs.readFileSync(shellPath, "utf8");
if (!shell.includes(PLACEHOLDER)) {
  console.error("build: shell.html is missing " + PLACEHOLDER);
  process.exit(1);
}
const html = shell.replace(PLACEHOLDER, bundle);

if (process.argv.includes("--check")) {
  const current = fs.existsSync(outPath) ? fs.readFileSync(outPath, "utf8") : "";
  if (current !== html) {
    console.error("build: index.html is out of date — run `node build.js`");
    process.exit(1);
  }
  console.log("build: index.html is up to date (" + files.length + " modules)");
  process.exit(0);
}

fs.writeFileSync(outPath, html);
const kb = (Buffer.byteLength(html) / 1024).toFixed(1);
console.log("build: index.html written from " + files.length + " modules, " + kb + " KB");
files.forEach((f) => {
  const n = (fs.statSync(path.join(srcDir, f)).size / 1024).toFixed(1);
  console.log("   " + f.padEnd(18) + n + " KB");
});
