import { _getAndroid } from "./_getAndroid.js";
import { _getTypeNumber } from "./_getTypeNumber.js";
import QRCodeModel from "./QRCodeModel.js";
import { QRErrorCorrectLevel } from "./QRErrorCorrectLevel.js";
import SVGDrawing from "./SVGDrawing.js";

/**
 * @typedef {Object} htOption
 * @property {boolean} useSVG Whether it should render as svg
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
      useSVG: true,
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
        useSVG: true,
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
      this._htOption.useSVG = vOption.useSVG;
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
      el = document.getElementById(el);
    }

    this._android = _getAndroid();
    this._el = el;
    this._oQRCode = null;
    if (this._htOption.useSVG) {
      // @ts-ignore
      this._oDrawing = new SVGDrawing(this._el, this._htOption);
    }

    if (this._htOption.text) {
      this.makeCode(this._htOption.text);
    }
  }

  /**
   * Make the QRCode
   *
   * @param {String} sText link data
   */
  makeCode(sText) {
    this._oQRCode = new QRCodeModel(
      _getTypeNumber(sText, this._htOption.correctLevel),
      this._htOption.correctLevel
    );
    this._oQRCode.addData(sText);
    this._oQRCode.make();
    //this._el.title = sText;
    // @ts-ignore
    this._oDrawing.draw(this._oQRCode);
    this.makeImage();
  }

  /**
   * Make the Image from Canvas element
   * - It occurs automatically
   * - Android below 3 doesn't support Data-URI spec.
   *
   * @private
   */
  makeImage() {
    if (
      typeof this._oDrawing.makeImage == "function" &&
      (!this._android || this._android >= 3)
    ) {
      this._oDrawing.makeImage();
    }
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
