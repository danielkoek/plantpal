import { SuperElement, html } from "../Base/SuperElement.js";

/**
 * HomePage, very basic welcome home controller
 */
export default class HomePage extends SuperElement {
  static getTagName = "home-page";
  constructor() {
    super();
  }
  /**
   * Default styling with Tailwind
   */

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
