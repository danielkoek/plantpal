// eslint-disable-next-line no-unused-vars
import QRCode from "./qrcodeOLD.js";
// eslint-disable-next-line no-unused-vars
import QRCodeModel from "./QRCodeModel.js";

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
export default class SVGDrawing {
  /**
   * @param {Element } el target element or 'id' attribute of element.
   * @param {htOption} htOption
   */

  constructor(el, htOption) {
    this._el = el;
    /**
     * @type {htOption}
     */
    this._htOption = htOption;
  }

  /**
   * @param {QRCodeModel} oQRCode
   */
  draw(oQRCode) {
    var _htOption = this._htOption;
    var _el = this._el;
    var nCount = oQRCode.getModuleCount();
    // var nWidth = Math.floor(_htOption.width / nCount);
    // var nHeight = Math.floor(_htOption.height / nCount);

    this.clear();

    // @ts-ignore
    function makeSVG(tag, attrs) {
      var el = document.createElementNS("http://www.w3.org/2000/svg", tag);

      for (var k in attrs) {
        // eslint-disable-next-line no-prototype-builtins
        if (attrs.hasOwnProperty(k)) el.setAttribute(k, attrs[k]);
      }
      return el;
    }

    var svg = makeSVG("svg", {
      viewBox: "0 0 " + String(nCount) + " " + String(nCount),
      width: "100%",
      height: "100%",
      fill: _htOption.colorLight,
    });
    svg.setAttributeNS(
      "http://www.w3.org/2000/xmlns/",
      "xmlns:xlink",
      "http://www.w3.org/1999/xlink"
    );
    _el.appendChild(svg);

    svg.appendChild(
      makeSVG("rect", {
        fill: _htOption.colorLight,
        width: "100%",
        height: "100%",
      })
    );
    svg.appendChild(
      makeSVG("rect", {
        fill: _htOption.colorDark,
        width: "1",
        height: "1",
        id: "template",
      })
    );

    for (var row = 0; row < nCount; row++) {
      for (var col = 0; col < nCount; col++) {
        if (oQRCode.isDark(row, col)) {
          var child = makeSVG("use", { x: String(col), y: String(row) });
          child.setAttributeNS(
            "http://www.w3.org/1999/xlink",
            "href",
            "#template"
          );
          svg.appendChild(child);
        }
      }
    }
  }
  clear() {
    while (this._el.hasChildNodes() && this._el.lastChild)
      this._el.removeChild(this._el.lastChild);
  }
}
