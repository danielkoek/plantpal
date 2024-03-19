import HtmlDrawer from "./HtmlDrawer.js";
import QRCodeModel from "./QRCodeModel.js";
import { QRErrorCorrectLevel } from "./QRMaskPattern.js";
import SvgDrawer from "./SvgDrawer.js";
/**
 * @typedef {Object} vOption
 * @property {string} text - QRCode link data
 * @property {number} width - default 256
 * @property {number} height - default 256
 * @property {number} typeNumber
 * @property {string} colorDark - "#000000"
 * @property {string} colorLight - "#ffffff"
 * @property {number} correctLevel - [L|M|Q|H]
 */
export default class QRCode {
  /**
   * @name QRCode.CorrectLevel
   */
  static CorrectLevel = QRErrorCorrectLevel;
  /**
   * @class QRCode
   * @constructor
   * @example
   * new QRCode(document.getElementById("test"), "http://jindo.dev.naver.com/collie");
   *
   * @example
   * var oQRCode = new QRCode("test", {
   *    text : "http://naver.com",
   *    width : 128,
   *    height : 128
   * });
   *
   * oQRCode.clear(); // Clear the QRCode.
   * oQRCode.makeCode("http://map.naver.com"); // Re-create the QRCode.
   *
   * @param {HTMLElement|String} el target element or 'id' attribute of element.
   * @param {vOption} vOption
   */
  constructor(el, vOption) {
    /**
     * @type {vOption} _htOption
     */
    this._htOption = {
      width: 256,
      height: 256,
      typeNumber: 4,
      colorDark: "#000000",
      colorLight: "#ffffff",
      correctLevel: QRErrorCorrectLevel.H,
    };
    // Overwrites options
    if (vOption) {
      for (var i in vOption) {
        this._htOption[i] = vOption[i];
      }
    }

    if (typeof el == "string") {
      el = document.getElementById(el);
    }

    if (this._htOption.useSVG) {
      this._oDrawing = SvgDrawer(this._el, this._htOption);
    } else {
      this._oDrawing = new HtmlDrawer(this._el, this._htOption);
    }

    this._android = QRCode._getAndroid();
    this._el = el;
    this._oQRCode = null;

    if (this._htOption.text) {
      this.makeCode(this._htOption.text);
    }
  }

  _isSupportCanvas() {
    return typeof CanvasRenderingContext2D != "undefined";
  }

  // android 2.x doesn't support Data-URI spec

  static _getAndroid() {
    var android = false;
    var sAgent = navigator.userAgent;

    if (/android/i.test(sAgent)) {
      // android
      android = true;
      var aMat = sAgent.toString().match(/android ([0-9]\.[0-9])/i);

      if (aMat && aMat[1]) {
        android = parseFloat(aMat[1]);
      }
    }

    return android;
  }
  _getUTF8Length(sText) {
    var replacedText = encodeURI(sText)
      .toString()
      .replace(/\%[0-9a-fA-F]{2}/g, "a");
    return replacedText.length + (replacedText.length != sText ? 3 : 0);
  }

  /**
   * Get the type by string length
   *
   * @private
   * @param {String} sText
   * @param {Number} nCorrectLevel
   * @return {Number} type
   */
  _getTypeNumber(sText, nCorrectLevel) {
    var nType = 1;
    var length = this._getUTF8Length(sText);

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
    this._oDrawing.clear();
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
   * Make the QRCode
   *
   * @param {String} sText link data
   */
  makeCode(sText) {
    this._oQRCode = new QRCodeModel(
      this._getTypeNumber(sText, this._htOption.correctLevel),
      this._htOption.correctLevel
    );
    this._oQRCode.addData(sText);
    this._oQRCode.make();
    this._el.title = sText;
    this._oDrawing.draw(this._oQRCode);
    this.makeImage();
  }
}
