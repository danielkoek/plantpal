import { SuperElement, html } from "../Base/SuperElement.js";

/**
 * Renders a base component, this includes a header and a box to put stuff into
 */
export default class BaseComponent extends SuperElement {
  constructor() {
    super();
    this.header = this.header || "";
  }
  static get properties() {
    return {
      header: { type: String },
    };
  }
  render() {
    return html` <!--Component-->
      <div
        class="mb-8 mt-2 divide-y divide-gray-200 overflow-hidden bg-white font-barlow shadow-lg ring-1 ring-black ring-opacity-5 sm_rounded"
      >
        ${this.header
          ? html`<div class="m-1 p-2 text-center">
              <span class="font-bold text-gray-500">${this.header}</span>
            </div>`
          : ""}
        <div class="p-4">
          <slot></slot>
        </div>
      </div>`;
  }
}
customElements.define("base-component", BaseComponent);
