import { SuperBaseHTMLElement } from "../Base/SuperBaseHTMLElement.js";
import "../Base/BaseComponent.js";

/**
 * HomePage, very basic welcome home controller
 */
export default class HomePage extends SuperBaseHTMLElement {
  static getTagName = "home-page";
  constructor() {
    super();
  }
  render() {
    return `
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
