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
  //tailwind-add: bg-loulou text-equator divide-equator
  render() {
    return ` <!--Component-->
      <div
        class="bg-${this.background} text-${this.textColor} divide-${
          this.textColor
        } font-barlow ring-opacity-5 sm:rounded mt-2 mb-8 divide-y overflow-hidden shadow-lg ring-1 ring-black"
      >
        ${
          this.header
            ? `<div class="text-${this.textColor} m-1 p-2 text-center">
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
