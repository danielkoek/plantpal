import { SuperElement, html } from "../Base/SuperElement.js";
import "../Base/BaseComponent.js";
import "../ShowCase/ColorsShowcase.js";
import "../ShowCase/NotificationsShowcase.js";

/**
 * HomePage, very basic welcome home controller
 */
export default class DesignPage extends SuperElement {
  static getTagName = "design-page";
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
          <h1>Showing some of the designs</h1>
          <div class="pt-4">Example page to show designs</div>
        </div>
      </base-component>
      <notifications-showcase></notifications-showcase>
      <colors-showcase></colors-showcase>
    `;
  }
}

customElements.define(DesignPage.getTagName, DesignPage);
