import QRCode from "../ThirdParty/QRCode.js";
import { QRErrorCorrectLevel } from "../ThirdParty/QRErrorCorrectLevel.js";

customElements.define(
  "qr-code",

  class extends HTMLElement {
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
      // @ts-ignore
      new QRCode(shadowRoot, {
        text: text,
        width: 256,
        height: 256,
        typeNumber: 4,
        colorDark: "#000000",
        colorLight: "#ffffff",
        correctLevel: QRErrorCorrectLevel.H,
      });
    }
  }
);
