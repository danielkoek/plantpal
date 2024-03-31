// eslint-disable-next-line no-unused-vars
import QRCodeModel from "./QRCodeModel.js";

export default class SvgDrawer {
  /**
   * Drawing QRCode by using canvas
   *
   * @constructor
   * @param {HTMLElement | null | undefined} el
   * @param {vOption} htOption QRCode Options
   */
  constructor(el, htOption) {
    this._el = el;
    this._htOption = htOption;
  }
  /**
   * @param {string} tag
   * @param {{ [x: string]: any; viewBox?: string; width?: string; height?: string; fill?: string; id?: string; x?: string; y?: string; hasOwnProperty?: any; }} attrs
   */
  makeSVG(tag, attrs) {
    var el = document.createElementNS("http://www.w3.org/2000/svg", tag);
    for (var k in attrs)
      if (Object.prototype.hasOwnProperty.call(attrs, k))
        el.setAttribute(k, attrs[k]);
    return el;
  }
  /**
   * Draw the QRCode
   *
   * @param {QRCodeModel} oQRCode
   */
  draw(oQRCode) {
    var _htOption = this._htOption;
    var _el = this._el;
    var nCount = oQRCode.getModuleCount();
    // var nWidth = Math.floor(_htOption.width / nCount);
    // var nHeight = Math.floor(_htOption.height / nCount);

    this.clear();

    var svg = this.makeSVG("svg", {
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
    _el?.appendChild(svg);

    svg.appendChild(
      this.makeSVG("rect", {
        fill: _htOption.colorLight,
        width: "100%",
        height: "100%",
      })
    );
    svg.appendChild(
      this.makeSVG("rect", {
        fill: _htOption.colorDark,
        width: "1",
        height: "1",
        id: "template",
      })
    );

    for (var row = 0; row < nCount; row++) {
      for (var col = 0; col < nCount; col++) {
        if (oQRCode.isDark(row, col)) {
          var child = this.makeSVG("use", { x: String(col), y: String(row) });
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
    while (this._el?.hasChildNodes())
      if (this._el.lastChild != null) this._el.removeChild(this._el.lastChild);
  }
}
