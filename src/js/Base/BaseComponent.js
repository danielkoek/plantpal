import { css } from "https://cdn.jsdelivr.net/gh/lit/dist/core/lit-core.min.js";
import { SuperElement, html } from "../Base/SuperElement.js";

/**
 * Renders a base component, this includes a header and a box to put stuff into
 */
export default class BaseComponent extends SuperElement {
  constructor() {
    super();
    this.header = this.header || "";
    this.background = this.background || "white";
    this.textColor == this.textColor || "black";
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
    return html` <!--Component-->
      <div
        class="bg-${this.background} text-${this.textColor} divide-${this
          .textColor} mb-8 mt-2 divide-y overflow-hidden font-barlow shadow-lg ring-1 ring-black ring-opacity-5 sm_rounded"
      >
        ${this.header
          ? html`<div class="text-${this.textColor} m-1 p-2 text-center">
              <span class="font-bold">${this.header}</span>
            </div>`
          : ""}
        <div class="p-4">
          <slot></slot>
        </div>
      </div>`;
  }
}
customElements.define("base-component", BaseComponent);
