import { SuperBaseHTMLElement } from "./SuperBaseHTMLElement.js";

/**
 * Renders a base component, this includes a header and a box to put stuff into
 */
export default class BaseComponent extends SuperBaseHTMLElement {
  constructor() {
    super();
    this.header = this.header || "";
    this.background = this.background || "white";
    this.textColor = this.textColor || "black";
  }
  static get properties() {
    return {
      header: { type: String },
      background: { type: String },
      textColor: { type: String },
    };
  }
  //tailwind-add: bg-loulou text-equator divide-equator/5 bg-white text-black divide-black/5
  render() {
    const background = this.background || "white";
    const textColor = this.textColor || "black";

    return ` <!--Component-->
      <div
        class="mx-auto max-w-7xl bg-${background} text-${textColor} divide-${textColor}/5 font-barlow sm:rounded mt-2 mb-8 divide-y overflow-hidden shadow-lg ring-1 ring-black/5"
      >
        ${
          this.header
            ? `<div class="text-${textColor} m-1 p-2 text-center">
              <span class="font-bold">${this.header}</span>
            </div>`
            : ""
        }
        <div class="p-4">
          <slot></slot>
        </div>
      </div>`;
  }
}
customElements.define("base-component", BaseComponent);
