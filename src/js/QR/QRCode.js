import HtmlDrawer from "./HtmlDrawer.js";
import QRCodeModel from "./QRCodeModel.js";
import { QRCodeLimitLength, QRErrorCorrectLevel } from "./QRMaskPattern.js";
import SvgDrawer from "./SvgDrawer.js";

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
      text: vOption.text ?? "",
      width: vOption.width ?? 256,
      height: 256,
      useSVG: true,
      colorDark: "#000000",
      colorLight: "#ffffff",
      correctLevel: QRErrorCorrectLevel.H,
    };

    if (typeof el == "string") {
      this._el = document.getElementById(el);
    }
    this._oQRCode = new QRCodeModel(
      this._getTypeNumber(this._htOption.text, this._htOption.correctLevel),
      this._htOption.correctLevel
    );
    this._oQRCode.addData(this._htOption.text);
    this._oQRCode.make();
    if (this._el != null) this._el.title = this._htOption.text;
    if (this._htOption.useSVG) {
      this._oDrawing = new SvgDrawer(this._el, this._htOption);
      this._oDrawing.draw(this._oQRCode);
    } else {
      this._oDrawing = new HtmlDrawer(this._el, this._htOption);
      this._oDrawing.draw(this._oQRCode);
    }
  }

  _isSupportCanvas() {
    return typeof CanvasRenderingContext2D != "undefined";
  }

  /**
   * @param {string } sText
   */
  _getUTF8Length(sText) {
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
}
