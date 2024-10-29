import { html, SuperElement } from "../Base/SuperElement.js";
import QRCode from "../ThirdParty/QRCode.js";
import { QRErrorCorrectLevel } from "../ThirdParty/QRErrorCorrectLevel.js";
export default class QrCodeFromUrl extends SuperElement {
  constructor() {
    super();
  }
  firstUpdated() {
    let element = this.renderRoot.querySelector("#qrcode");
    if (element)
      new QRCode(element, {
        useSVG: true,
        text: location.href,
        width: 256,
        height: 256,
        typeNumber: 4,
        colorDark: "#000000",
        colorLight: "#ffffff",
        correctLevel: QRErrorCorrectLevel.H,
      });
  }
  render() {
    return html`
      <svg
        xmlns="http://www.w3.org/2000/svg"
        xmlns:xlink="http://www.w3.org/1999/xlink"
        viewBox="0 0 100 100"
      >
        <g id="qrcode" />
      </svg>
    `;
  }
}
customElements.define("qr-code", QrCodeFromUrl);
