#!/usr/bin/env node
/**
 * build.js — inline src/three.min.js and src/forest.js into index.html.
 *
 * The result is one self-contained file: no server, no CDN, no asset files.
 *   node build.js
 */
const fs = require("fs");
const path = require("path");

const root = __dirname;
const shell = fs.readFileSync(path.join(root, "src/shell.html"), "utf8");
const three = fs.readFileSync(path.join(root, "src/three.min.js"), "utf8");
const forest = fs.readFileSync(path.join(root, "src/forest.js"), "utf8");

for (const [name, src] of [["three", three], ["forest", forest]]) {
  if (/<\/script/i.test(src)) {
    console.error(`build: src/${name} contains a closing script tag; refusing to inline`);
    process.exit(1);
  }
}

const out = shell
  .replace('<script src="three.min.js"></script>',
    "<script>/* three.js r149 (MIT) — inlined so this file works offline */\n" + three + "\n</script>")
  .replace('<script src="forest.js"></script>', "<script>\n" + forest + "\n</script>");

fs.writeFileSync(path.join(root, "index.html"), out);
console.log("built index.html  " + Math.round(out.length / 1024) + " KB");
