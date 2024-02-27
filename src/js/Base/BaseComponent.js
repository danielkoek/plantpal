import {
  LitElement,
  html,
} from "https://cdn.jsdelivr.net/gh/lit/dist/core/lit-core.min.js";

// @ts-ignore
import tailwind from "../../css/tailwind.js";
/**
 * Renders a base component, this includes a header and a box to put stuff into
 */
export default class BaseComponent extends LitElement {
  constructor() {
    super();
    this.header = this.header || "";
  }
  /**
   * Default styling with Tailwind
   */
  static get styles() {
    return [tailwind];
  }
  static get properties() {
    return {
      header: { type: String },
    };
  }
  render() {
    return html` <!--Component-->
      <div
        class="divide-y divide-gray-200 shadow-lg ring-1 ring-black ring-opacity-5 mt-2 mb-8 overflow-hidden bg-white font-barlow sm_rounded"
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
