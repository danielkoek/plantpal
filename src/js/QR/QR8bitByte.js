import { QRMode } from "./QRMode.js";

export default class QR8bitByte {
  /**
   * @param {any} data
   */
  constructor(data) {
    this.mode = QRMode.MODE_8BIT_BYTE;
    this.data = data;
    this.parsedData = [];

    // Added to support UTF-8 Characters
    for (var i = 0, l = this.data.length; i < l; i++) {
      var byteArray = [];
      var code = this.data.charCodeAt(i);

      if (code > 65536) {
        byteArray[0] = 240 | ((code & 1835008) >>> 18);
        byteArray[1] = 128 | ((code & 258048) >>> 12);
        byteArray[2] = 128 | ((code & 4032) >>> 6);
        byteArray[3] = 128 | (code & 63);
      } else if (code > 2048) {
        byteArray[0] = 224 | ((code & 61440) >>> 12);
        byteArray[1] = 128 | ((code & 4032) >>> 6);
        byteArray[2] = 128 | (code & 63);
      } else if (code > 128) {
        byteArray[0] = 192 | ((code & 1984) >>> 6);
        byteArray[1] = 128 | (code & 63);
      } else {
        byteArray[0] = code;
      }

      this.parsedData.push(byteArray);
    }

    this.parsedData = Array.prototype.concat.apply([], this.parsedData);

    if (this.parsedData.length != this.data.length) {
      this.parsedData.unshift(191);
      this.parsedData.unshift(187);
      this.parsedData.unshift(239);
    }
  }
  getLength() {
    return this.parsedData.length;
  }
  /**
   * @param {{ put: (arg0: any, arg1: number) => void; }} buffer
   */
  write(buffer) {
    for (var i = 0, l = this.parsedData.length; i < l; i++) {
      buffer.put(this.parsedData[i], 8);
    }
  }
}
