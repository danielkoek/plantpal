import QRCode from "../ThirdParty/QRCode.js";
import { QRErrorCorrectLevel } from "../ThirdParty/QRErrorCorrectLevel.js";
export default class QrCodeFromUrl extends HTMLElement {
  constructor() {
    super();
    const shadowRoot = this.attachShadow({ mode: "open" });
    // @ts-ignore
    new QRCode(shadowRoot, {
      text: location.href,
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
