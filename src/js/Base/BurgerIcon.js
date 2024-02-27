import {
  LitElement,
  html,
} from "https://cdn.jsdelivr.net/gh/lit/dist/core/lit-core.min.js";
// @ts-ignore
import tailwind from "../../css/tailwind.js";
export default class BurgerIcon extends LitElement {
  static get styles() {
    return [tailwind];
  }
  static get properties() {
    return {
      open: { type: Boolean },
    };
  }
  constructor() {
    super();
    this.open = false;
  }
  render() {
    //tailwind-add: absolute left-0 block h-2 duration-200 ease-in-out transform rounded-lg bg-green-400
    var common =
      "absolute left-0 block h-1 duration-200 ease-in-out transform rounded bg-green-400";
    return html`
      <button
        class="flex items-center px-2 py-2 focus_outline-none"
        aria-label="menu-mobile"
      >
        <div class="relative h-6 w-5">
          <span
            class="${common} ${this.open ? "rotate-45 top-2" : "top-0"} w-full"
          ></span>
          <span class="${common} ${this.open ? "w-0" : "w-full"} top-2"></span>
          <span
            class="${common} ${this.open ? "-rotate-45 top-2" : "top-4"} w-full"
          ></span>
        </div>
      </button>
    `;
  }
}

customElements.define("burger-icon", BurgerIcon);
