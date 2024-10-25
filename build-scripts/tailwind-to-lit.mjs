import fs from "fs";
import fse from "fs-extra";
import path from "path";
import process from "process";
import postcss from "postcss";
import tailwindcss from "tailwindcss";
import cssnano from "cssnano";
// 1m means bold, 0m reset whatever was previous, 32m is green %s next string
const format = "\x1b[1m[tailwind-to-lit]\x1b[0m \x1b[32m%s\x1b[0m";
const cssResultModule = (/** @type {string} */ cssText) =>
  `import { css } from "https://cdn.jsdelivr.net/gh/lit/dist/core/lit-core.min.js"; 
export default css\`${cssText.replace(/\\/g, "")}\`; `;
const processCSS = (css, from) =>
  postcss([
    tailwindcss,
    cssnano({
      preset: [
        "default",
        {
          discardComments: {
            removeAll: true,
          },
        },
      ],
    }),
  ]).process(css, { from: from });
export default class Build {
  constructor() {
    this.tailwindFile = path.relative(process.cwd(), "src/css/tailwind.tail");
    fse.copySync("src", "build", {
      filter: src => {
        return !src.includes(".tail");
      },
    });
    console.info(format, "Files moved");
    // build it once, then see setup watcher if needed
    this.rebuildTailwindIfNecessary().then(() => this.setup());
  }
  async rebuildTailwindIfNecessary() {
    try {
      // get the css
      const { css } = await processCSS(
        fs.readFileSync(this.tailwindFile, "utf-8"),
        this.tailwindFile
      );
      // create file if doesn't exist
      if (!fs.existsSync("build/css/tailwind.js"))
        fs.writeFileSync("build/css/tailwind.js", cssResultModule(css));

      // get the old content
      const oldContentCssInHtml = fs
        .readFileSync("build/index.html", "utf-8")
        .toString();
      const oldContentJs = fs
        .readFileSync("build/css/tailwind.js", "utf-8")
        .toString();
      const regex = /<style>(.*?)<\/*style>/s;
      const expectedStyle = `<style>
        /* tailwind.css */ 
        ${css.toString()}
        </style>`;
      const correctHtml = oldContentCssInHtml.replace(regex, expectedStyle);
      if (oldContentCssInHtml !== correctHtml) {
        fs.writeFileSync("build/index.html", correctHtml);
        console.info(format, "New index.html generated");
      }
      if (oldContentJs !== cssResultModule(css).toString()) {
        fs.writeFileSync("build/css/tailwind.js", cssResultModule(css));
        console.info(format, "New tailwind file build");
      }
      //file written successfully
    } catch (err) {
      console.error(err);
      console.error(format, "\x1b[31mNo new tailwind file was build\x1b[22m");
    }
  }
  setup() {
    if (process.argv.slice(2).indexOf("--watch") !== -1) this.setupWatcher();
  }
  setupWatcher() {
    console.info(format, "Watching for file changes");
    let lastTimeFileChanged = new Map();
    let relativePath = path.relative(process.cwd(), "src");
    fs.watch(relativePath, { recursive: true }, (eventType, fileName) => {
      if (eventType != "change") return;
      const file = path.resolve(relativePath, fileName);
      const fileTimeNow = fs.statSync(file).mtimeMs;
      // if the file time now is equal to what it was, no need to update
      // node does this weird thing where there is multiple watch event fired when a change happens
      // this prevents that
      if (lastTimeFileChanged?.get(file) === fileTimeNow) return;
      lastTimeFileChanged?.set(file, fileTimeNow);
      // copy new file over
      fse.copySync(file, file.replace("src", "build"), {
        filter: src => {
          return !src.includes(".tail");
        },
      });
      console.info(format, `${path.basename(fileName)} updated`);
      // only when a JS file is changed, do we want to check if tailwind needs to be rebuild
      this.rebuildTailwindIfNecessary();
    });
  }
}

new Build();
