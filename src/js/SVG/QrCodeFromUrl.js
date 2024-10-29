import QRCode from "../ThirdParty/QRCode.js";
import { QRErrorCorrectLevel } from "../ThirdParty/QRErrorCorrectLevel.js";
/**
 * A custom element that fires event on value change.
 *
 * @element qr-code
 *
 * @attr {string} text - value to set the svg with
 */
export default class QrCodeFromUrl extends HTMLElement {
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
  render() {}
}
customElements.define("qr-code", QrCodeFromUrl);
