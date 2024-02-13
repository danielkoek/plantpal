import { LitElement, html } from "https://cdn.jsdelivr.net/npm/lit/+esm";
// @ts-ignore
import tailwind from "../../../../build/css/tailwind.js";

export default class SimpleMenu extends LitElement {
  constructor() {
    super();
  }
  static get styles() {
    return [tailwind];
  }

  render() {
    return html`
      <!--NAV-->
      <nav
        class="relative mx-auto flex flex-wrap items-center justify-between bg-white-1000 font-barlow shadow-xl print_hidden"
      >
        YO
      </nav>
    `;
  }
}

customElements.define("simple-menu", SimpleMenu);
