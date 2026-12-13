// Builds dist/dikhao.html: one file with the app, styles and fonts inside.
// Usage: npm run build   (add --dev to skip minifying)
import * as esbuild from "esbuild";
import fs from "fs";
import path from "path";

const root = path.dirname(new URL(import.meta.url).pathname);
const dev = process.argv.includes("--dev");

const fonts = JSON.parse(fs.readFileSync(path.join(root, "fonts/fonts.json"), "utf8"));
const fontCss = fonts
  .map((f) => {
    const b64 = fs.readFileSync(path.join(root, "fonts", f.file)).toString("base64");
    return `@font-face{font-family:'${f.family}';font-style:${f.style};font-weight:${f.weight};font-display:${f.display};src:url(data:font/woff2;base64,${b64}) format('woff2');unicode-range:${f.unicodeRange}}`;
  })
  .join("\n");

const css = await esbuild.transform(fs.readFileSync(path.join(root, "src/styles.css"), "utf8"), {
  loader: "css",
  minify: !dev,
});

const js = await esbuild.build({
  entryPoints: [path.join(root, "src/js/main.js")],
  bundle: true,
  format: "iife",
  minify: !dev,
  target: ["chrome80", "firefox78", "safari13"],
  charset: "utf8",
  write: false,
  legalComments: "none",
});
const code = js.outputFiles[0].text.replace(/<\/script/gi, "<\\/script");

let html = fs.readFileSync(path.join(root, "src/index.template.html"), "utf8");
html = html
  .replace("<!--FONTS-->", () => `<style>${fontCss}</style>`)
  .replace("<!--CSS-->", () => `<style>${css.code}</style>`)
  .replace("<!--JS-->", () => `<script>${code}</script>`);

fs.mkdirSync(path.join(root, "dist"), { recursive: true });
fs.writeFileSync(path.join(root, "dist/dikhao.html"), html);
console.log(`dist/dikhao.html ${(html.length / 1024).toFixed(0)} KB (app code ${(code.length / 1024).toFixed(0)} KB)`);
