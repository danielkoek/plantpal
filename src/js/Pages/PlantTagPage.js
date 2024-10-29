import PlantTagService from "../API/PlantTagApi.js";
import { SuperElement, html } from "../Base/SuperElement.js";
import "../Base/BaseComponent.js";
import "../SVG/QrCodeFromUrl.js";
import "../Components/EditPlantTag.js";

/**
 * HomePage, very basic welcome home controller
 */
export default class PlantTagPage extends SuperElement {
  static getTagName = "plant-tag-page";
  constructor() {
    super();
    const found = new RegExp("(?<user>\\w+)\\/tag\\/(?<tag>\\d+)$", "g").exec(
      new URL(window.location.toString()).pathname
    )?.groups;
    this.tag = found?.tag ?? "";
    this.user = found?.user ?? "";
    this.searching = true;
    this.error = false;
    this.plantTagService = new PlantTagService();
  }

  async connectedCallback() {
    super.connectedCallback();

    this.searching = false;
    this.requestUpdate("searching", true);
    try {
      var details = await this.plantTagService.getDetail(this.user, this.tag);
      if (details) {
        this.details = details;
      }
      // console.log(details);
    } catch (e) {
      console.error(e);
      this.error = true;
      this.requestUpdate("error", false);
    }
  }
  render() {
    return html`
      <base-component header="Plant tag #${this.tag}">
        <div class="flex"></div>
        <div class="w-32">
          <qr-code text="${location.href}"></qr-code>
        </div>
        <edit-plant-tag user=${this.user} tag=${this.tag}></edit-plant-tag>
      </base-component>
    `;
  }
}

customElements.define(PlantTagPage.getTagName, PlantTagPage);
