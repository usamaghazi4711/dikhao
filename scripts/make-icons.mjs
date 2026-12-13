// Makes src/js/data/icon-set.js from the Tabler icon set (MIT licence).
// Run once after changing scripts/icon-list.json:  node scripts/make-icons.mjs <path to @tabler/icons>
import fs from "fs";
import path from "path";
const root = path.dirname(path.dirname(new URL(import.meta.url).pathname));
const tabler = process.argv[2] || path.join(root, "node_modules/@tabler/icons");
const list = JSON.parse(fs.readFileSync(path.join(root, "scripts/icon-list.json"), "utf8"));
const svgs = {};
const cats = [];
for (const [id, ur, en, items] of list) {
  const names = [];
  for (const [name, words] of items) {
    if (!svgs[name]) {
      let s = fs.readFileSync(path.join(tabler, "icons/outline", name + ".svg"), "utf8");
      s = s.replace(/<!--[\s\S]*?-->/g, "").replace(/^[\s\S]*?<svg[^>]*>/, "").replace(/<\/svg>\s*$/, "");
      s = s.replace(/<path stroke="none" d="M0 0h24v24H0z" fill="none"\s*\/>/, "").replace(/\s+/g, " ").trim();
      svgs[name] = { svg: s, words: new Set() };
    }
    words.split(/\s+/).forEach((w) => svgs[name].words.add(w));
    names.push(name);
  }
  cats.push({ id, ur, en, names });
}
const out =
  "// Icons from Tabler Icons (MIT licence, https://tabler.io/icons). Made by scripts/make-icons.mjs.\n" +
  "export const ICON_SET = " +
  JSON.stringify(Object.fromEntries(Object.entries(svgs).map(([k, v]) => [k, [v.svg, [...v.words].join(" ")]])), null, 0) +
  ";\nexport const ICON_CATS = " + JSON.stringify(cats) + ";\n";
fs.mkdirSync(path.join(root, "src/js/data"), { recursive: true });
fs.writeFileSync(path.join(root, "src/js/data/icon-set.js"), out);
console.log(Object.keys(svgs).length, "icons,", (out.length / 1024).toFixed(0), "KB");
