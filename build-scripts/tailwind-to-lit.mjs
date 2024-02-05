import fs from "fs";
import fse from "fs-extra";
import path from "path";
import process from "process";
import postcss from "postcss";
import tailwindcss from "tailwindcss";
import cssnano from "cssnano";
const cssResultModule = (/** @type {string} */ cssText) =>
  `import { css } from "https://cdn.jsdelivr.net/npm/lit/+esm"; \n
export default css\` \r
${cssText.replace(/\\/g, "")} \r
\`; `;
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
    console.info("Done copying main files");
    // build it once, then see setup watcher if needed
    this.rebuildTailwindIfNecessary().then(() => this.setup());
  }
  async rebuildTailwindIfNecessary() {
    const { css } = await processCSS(
      fs.readFileSync(this.tailwindFile, "utf-8"),
      this.tailwindFile
    );
    try {
      // create file if doesn't exist
      if (!fs.existsSync("build/css/tailwind.css"))
        fs.writeFileSync("build/css/tailwind.css", css);
      const oldContent = fs.readFileSync("build/css/tailwind.css", "utf-8");
      if (oldContent.toString() !== css.toString()) {
        fs.writeFileSync("build/css/tailwind.css", css);
        fs.writeFileSync("build/css/tailwind.js", cssResultModule(css));
        console.log("\x1b[42m New tailwind file build \x1b[0m");
      }
      //file written successfully
    } catch (err) {
      console.error(err);
    }
  }
  setup() {
    if (process.argv.slice(2).indexOf("--watch") !== -1) this.setupWatcher();
  }
  setupWatcher() {
    console.log("\x1b[32m Watching for file changes \x1b[0m");
    let lastTimeFileChanged = new Map();
    let relativePath = path.relative(process.cwd(), "src");
    fs.watch(relativePath, { recursive: true }, (_eventType, fileName) => {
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
      console.log(`${path.basename(fileName)} updated`);
      // only when a JS file is changed, do we want to check if tailwind needs to be rebuild
      if (path.basename(fileName).endsWith(".js"))
        this.rebuildTailwindIfNecessary();
    });
  }
}

new Build();
