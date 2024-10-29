import { html, SuperElement } from "../Base/SuperElement.js";
import QRCode from "../ThirdParty/qrcodeOLD.js";
export default class QrCodeFromUrl extends SuperElement {
  constructor() {
    super();
  }
  firstUpdated() {
    let element = this.renderRoot.querySelector("#qrcode");
    if (element)
      new QRCode(element, {
        width: 100,
        height: 100,
        useSVG: true,
        text: location.href,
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
