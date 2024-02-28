import { minify } from "terser";
import fs from "fs";
import path from "path";
import getFolderSize from "get-folder-size";
const format = "\u001b[1m[minify]\u001b[0m \u001b[32m%s\u001b[0m";
export default class Minify {
  constructor() {
    const files = this.getAllFiles("./build");
    this.minifyFiles(files);
  }
  /**
   * @param {number} bytes
   */
  convertBytes(bytes) {
    const sizes = ["Bytes", "KB", "MB", "GB", "TB"];
    if (bytes == 0) return "n/a";
    const i = Math.floor(Math.log(bytes) / Math.log(1024));
    if (i == 0) return bytes + " " + sizes[i];
    return (bytes / Math.pow(1024, i)).toFixed(1) + "" + sizes[i];
  }

  /**
   * @param {string[]} arrayOfFiles
   */
  getTotalSize(arrayOfFiles) {
    let totalSize = 0;
    arrayOfFiles.forEach(filePath => {
      totalSize += fs.statSync(filePath).size;
    });
    return totalSize;
  }
  /**
   * @param {string} dirPath
   * @param {string[]} [arrayOfFiles]
   */
  getAllFiles(dirPath, arrayOfFiles) {
    let files = fs.readdirSync(dirPath);
    arrayOfFiles = arrayOfFiles || [];
    files.forEach(file => {
      if (fs.statSync(dirPath + "/" + file).isDirectory()) {
        arrayOfFiles = this.getAllFiles(dirPath + "/" + file, arrayOfFiles);
      } else {
        arrayOfFiles.push(path.join(dirPath, "/", file));
      }
    });

    return arrayOfFiles.filter(path => path.match(/\.js$/));
  }
  /**
   * @param {string[]} filePaths
   */
  async minifyFiles(filePaths) {
    console.info(format, "Starting");
    const current = await getFolderSize.strict("./build");
    console.info(
      format,
      `\u001b[1mFrom: \u001b[22m${this.convertBytes(current)}`
    );

    filePaths.forEach(async filePath => {
      let content = fs.readFileSync(filePath, "utf8");
      const minifyOutput = await minify(content, {
        ecma: 2020,
        compress: true,
        module: true,
        mangle: true,
      });
      fs.writeFileSync(filePath, minifyOutput.code);
    });
    const newFileSize = await getFolderSize.strict("./build");
    console.info(
      format,
      `\u001b[1mTo: \u001b[22m${this.convertBytes(newFileSize)}`
    );
  }
}
new Minify();
