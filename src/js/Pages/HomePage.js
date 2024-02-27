import {
  LitElement,
  html,
} from "https://cdn.jsdelivr.net/gh/lit/dist/core/lit-core.min.js";
// @ts-ignore
import tailwind from "../../css/tailwind.js";
import "../Base/BaseComponent.js";

/**
 * HomePage, very basic welcome home controller
 */
export default class HomePage extends LitElement {
  static getTagName = "home-page";
  constructor() {
    super();
  }
  /**
   * Default styling with Tailwind
   */
  static get styles() {
    return [tailwind];
  }

  render() {
    return html`
      <base-component header="Home page">
        <div class="p-8 text-left">
          <h1>Welcome</h1>
          <div class="pt-4">Welcome on plantpal</div>
        </div>
      </base-component>
    `;
  }
}

customElements.define(HomePage.getTagName, HomePage);
