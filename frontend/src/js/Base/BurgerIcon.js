import { SuperBaseHTMLElement } from "./SuperBaseHTMLElement.js";

export default class BurgerIcon extends SuperBaseHTMLElement {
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
    return `
      <button
        class="flex items-center px-2 py-2 focus:outline-none"
        aria-label="menu-mobile"
      >
        <div class="relative w-5 h-6">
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
