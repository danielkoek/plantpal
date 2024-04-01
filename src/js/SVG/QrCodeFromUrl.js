import { html, SuperElement } from "../Base/SuperElement.js";
export default class QrCodeFromUrl extends SuperElement {
  constructor() {
    super();
  }
  firstUpdated() {
    let element = this.renderRoot.querySelector("#qrcode");

    // @ts-ignore
    // eslint-disable-next-line no-undef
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
