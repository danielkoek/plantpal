import { SuperElement, html } from "../Base/SuperElement.js";
import "../Base/BaseComponent.js";
import "../ShowCase/ColorsShowcase.js";
import "../ShowCase/NotificationsShowcase.js";
import "../ShowCase/CustomShowcase.js";

/**
 * HomePage, very basic welcome home controller
 */
export default class DesignPage extends SuperElement {
  static getTagName = "design-page";
  constructor() {
    super();
  }
  render() {
    return html`
      <custom-showcase></custom-showcase>
      <notifications-showcase></notifications-showcase>
      <colors-showcase></colors-showcase>
    `;
  }
}

customElements.define(DesignPage.getTagName, DesignPage);
