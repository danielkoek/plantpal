import { QRCodeLimitLength } from "./QRCodeLimitLength.js";
import QRCodeModel from "./QRCodeModel.js";
import { QRErrorCorrectLevel } from "./QRErrorCorrectLevel.js";

customElements.define(
  "qr-code",
  class QRCode extends HTMLElement {
    /**
     * @attr {string} text - value to set the svg with
     */
    text = "";
    constructor() {
      super();
      const shadowRoot = this.attachShadow({ mode: "open" });
      let text = location.href;
      if (this.hasAttribute("text")) {
        text = this.getAttribute("text") ?? location.href;
      }
      this._el = shadowRoot;
      this._htOption = {
        text: text,
        width: 256,
        height: 256,
        typeNumber: 4,
        colorDark: "#000000",
        colorLight: "#ffffff",
        correctLevel: QRErrorCorrectLevel.H,
      };

      this._QRCodeModel = new QRCodeModel(
        QRCode.getTypeNumber(this._htOption.text, this._htOption.correctLevel),
        this._htOption.correctLevel
      );
      this._QRCodeModel.addData(this._htOption.text);
      this._QRCodeModel.make();
      this.draw(this._QRCodeModel);
      // @ts-ignore
      new QRCode(shadowRoot);
    }
    /**
     * @param {string } sText
     */
    static getUTF8Length(sText) {
      const replacedText = encodeURI(sText)
        .toString()
        .replace(/%[0-9a-fA-F]{2}/g, "a");
      return (
        replacedText.length + (replacedText.length != sText.length ? 3 : 0)
      );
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
     * @param {QRCodeModel} oQRCode
     */
    draw(oQRCode) {
      var nCount = oQRCode.getModuleCount();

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
        fill: this._htOption.colorLight,
      });
      svg.setAttributeNS(
        "http://www.w3.org/2000/xmlns/",
        "xmlns:xlink",
        "http://www.w3.org/1999/xlink"
      );
      this._el.appendChild(svg);

      svg.appendChild(
        makeSVG("rect", {
          fill: this._htOption.colorLight,
          width: "100%",
          height: "100%",
        })
      );

      for (var row = 0; row < nCount; row++) {
        for (var col = 0; col < nCount; col++) {
          if (oQRCode.isDark(row, col)) {
            svg.appendChild(
              makeSVG("rect", {
                fill: this._htOption.colorDark,
                width: "1",
                height: "1",
                x: col,
                y: row,
              })
            );
          }
        }
      }
    }
    clear() {
      while (this._el.hasChildNodes() && this._el.lastChild)
        this._el.removeChild(this._el.lastChild);
    }
  }
);
