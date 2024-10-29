import { QRCodeLimitLength } from "./QRCodeLimitLength.js";
import QRCodeModel from "./QRCodeModel.js";
import { QRErrorCorrectLevel } from "./QRErrorCorrectLevel.js";
import SVGDrawing from "./SVGDrawing.js";

/**
 * @typedef {Object} htOption
 * @property {string | null} text
 * @property {number} width 256
 * @property {number} height 256
 * @property {number} typeNumber 4
 * @property {string} colorDark "#000000"
 * @property {string} colorLight "#ffffff"
 * @property {number} correctLevel  QRErrorCorrectLevel.H [L|M|Q|H]
 */
export default class QRCode {
  /**
   * @param {Element|string} el
   * @param {htOption} vOption
   */
  constructor(el, vOption) {
    /**
     * @type {htOption}
     */
    this._htOption = {
      text: null,
      width: 256,
      height: 256,
      typeNumber: 4,
      colorDark: "#000000",
      colorLight: "#ffffff",
      correctLevel: QRErrorCorrectLevel.H,
    };

    if (typeof vOption === "string") {
      vOption = {
        text: vOption,
        width: 256,
        height: 256,
        typeNumber: 4,
        colorDark: "#000000",
        colorLight: "#ffffff",
        correctLevel: QRErrorCorrectLevel.H,
      };
    }

    // Overwrites options
    if (vOption) {
      this._htOption.text = vOption.text;
      this._htOption.width = vOption.width;
      this._htOption.height = vOption.height;
      this._htOption.typeNumber = vOption.typeNumber;
      this._htOption.colorDark = vOption.colorDark;
      this._htOption.colorLight = vOption.colorLight;
      this._htOption.correctLevel = vOption.correctLevel;
    }

    if (typeof el == "string") {
      // @ts-ignore
      this._el = document.getElementById(el);
    } else {
      this._el = el;
    }

    this._oQRCode = null;
    if (this._el) this._oDrawing = new SVGDrawing(this._el, this._htOption);

    if (this._htOption.text) {
      this.makeCode(this._htOption.text);
    }
  }
  /**
   * @param {string } sText
   */
  getUTF8Length(sText) {
    var replacedText = encodeURI(sText)
      .toString()
      .replace(/%[0-9a-fA-F]{2}/g, "a");
    return replacedText.length + (replacedText.length != sText.length ? 3 : 0);
  }
  /**
   * Get the type by string length
   *
   * @private
   * @param {String} sText
   * @param {Number} nCorrectLevel
   * @return {Number} type
   */

  getTypeNumber(sText, nCorrectLevel) {
    var nType = 1;
    var length = this.getUTF8Length(sText);

    for (var i = 0, len = QRCodeLimitLength.length; i <= len; i++) {
      var nLimit = 0;

      switch (nCorrectLevel) {
        case QRErrorCorrectLevel.L:
          nLimit = QRCodeLimitLength[i][0];
          break;
        case QRErrorCorrectLevel.M:
          nLimit = QRCodeLimitLength[i][1];
          break;
        case QRErrorCorrectLevel.Q:
          nLimit = QRCodeLimitLength[i][2];
          break;
        case QRErrorCorrectLevel.H:
          nLimit = QRCodeLimitLength[i][3];
          break;
      }

      if (length <= nLimit) {
        break;
      } else {
        nType++;
      }
    }

    if (nType > QRCodeLimitLength.length) {
      throw new Error("Too long data");
    }

    return nType;
  }
  /**
   * Make the QRCode
   *
   * @param {String} sText link data
   */
  makeCode(sText) {
    this._oQRCode = new QRCodeModel(
      this.getTypeNumber(sText, this._htOption.correctLevel),
      this._htOption.correctLevel
    );
    this._oQRCode.addData(sText);
    this._oQRCode.make();
    this._oDrawing?.draw(this._oQRCode);
  }

  /**
   * Clear the QRCode
   */
  clear() {
    // @ts-ignore
    this._oDrawing.clear();
  }

  /**
   * @name QRCode.CorrectLevel
   */
  CorrectLevel = QRErrorCorrectLevel;
}
