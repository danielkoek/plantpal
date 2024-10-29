import { QRCodeLimitLength } from "./QRCodeLimitLength.js";
import QRCodeModel from "./QRCodeModel.js";
import { QRErrorCorrectLevel } from "./QRErrorCorrectLevel.js";
import SVGDrawing from "./SVGDrawing.js";

/**
 * @typedef {Object} htOption
 * @property {string } text
 * @property {number} width 256
 * @property {number} height 256
 * @property {number} typeNumber 4
 * @property {string} colorDark "#000000"
 * @property {string} colorLight "#ffffff"
 * @property {number} correctLevel  QRErrorCorrectLevel.H [L|M|Q|H]
 */
export default class QRCode {
  /**
   * @param {Element} el
   * @param {htOption} vOption
   */
  constructor(el, vOption) {
    /**
     * @type {htOption}
     */
    this._htOption = vOption;
    this._el = el;
    if (!this._el) throw new Error("Need a element, none provided");

    this._svgDrawing = new SVGDrawing(this._el, this._htOption);
    this._QRCodeModel = new QRCodeModel(
      QRCode.getTypeNumber(this._htOption.text, this._htOption.correctLevel),
      this._htOption.correctLevel
    );
    this._QRCodeModel.addData(this._htOption.text);
    this._QRCodeModel.make();
    this._svgDrawing.draw(this._QRCodeModel);
  }
  /**
   * @param {string } sText
   */
  static getUTF8Length(sText) {
    const replacedText = encodeURI(sText)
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

  static getTypeNumber(sText, nCorrectLevel) {
    var nType = 1;
    var length = QRCode.getUTF8Length(sText);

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
   * Clear the QRCode
   */
  clear() {
    // @ts-ignore
    this._svgDrawing.clear();
  }

  /**
   * @name QRCode.CorrectLevel
   */
  CorrectLevel = QRErrorCorrectLevel;
}
